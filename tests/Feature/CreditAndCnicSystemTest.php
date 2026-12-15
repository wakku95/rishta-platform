<?php

namespace Tests\Feature;

use App\Models\CnicRecord;
use App\Models\ContactUnlock;
use App\Models\Profile;
use App\Models\ProfileVerification;
use App\Models\RishtaRequest;
use App\Models\SystemSetting;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class CreditAndCnicSystemTest extends TestCase
{
    use RefreshDatabase;

    protected function createUser(string $role = User::ROLE_USER, string $gender = 'female', bool $withProfile = true): User
    {
        $user = User::factory()->create([
            'role' => $role,
            'status' => 'active',
            'password' => Hash::make('SecretPass123'),
            'email_verified_at' => now(),
        ]);

        if ($withProfile) {
            Profile::create([
                'user_id' => $user->id,
                'profile_code' => 'RN-' . strtoupper(Str::random(6)),
                'gender' => $gender,
                'date_of_birth' => '1997-04-10',
                'religion' => 'Islam',
                'sect' => 'Sunni',
                'city' => 'Lahore',
                'education' => 'BS',
                'profession' => 'Teacher',
                'marital_status' => 'never_married',
                'height' => 165,
                'managed_by' => 'self',
                'profile_status' => 'active',
            ]);
        }

        return $user->fresh('profile');
    }

    public function test_cnic_verification_grants_free_credit_for_female_only_and_prevents_duplicates_even_after_deletion(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'male', false);
        $female = $this->createUser(User::ROLE_USER, 'female');
        $male = $this->createUser(User::ROLE_USER, 'male');

        $femaleVerification = ProfileVerification::create([
            'user_id' => $female->id,
            'type' => ProfileVerification::TYPE_IDENTITY,
            'status' => ProfileVerification::STATUS_PENDING,
            'submitted_at' => now(),
        ]);

        $maleVerification = ProfileVerification::create([
            'user_id' => $male->id,
            'type' => ProfileVerification::TYPE_IDENTITY,
            'status' => ProfileVerification::STATUS_PENDING,
            'submitted_at' => now(),
        ]);

        // 1. Approving female verification with CNIC grants +1 credit
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/verifications/{$femaleVerification->id}/approve", [
                'cnic_number' => '35202-1234567-1',
            ])
            ->assertStatus(Response::HTTP_OK)
            ->assertJsonPath('data.bonus_granted', true)
            ->assertJsonPath('data.bonus_amount', 1);

        $this->assertEquals(1, $female->fresh()->unlock_credits);
        $this->assertDatabaseHas('cnic_records', [
            'user_id' => $female->id,
            'cnic_masked' => '35202-*******-1',
        ]);

        // 2. Approving male verification saves CNIC for duplicate check, but grants 0 credits under female_only
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/verifications/{$maleVerification->id}/approve", [
                'cnic_number' => '35202-7654321-1',
            ])
            ->assertStatus(Response::HTTP_OK)
            ->assertJsonPath('data.bonus_granted', false)
            ->assertJsonPath('data.bonus_amount', 0);

        $this->assertEquals(0, $male->fresh()->unlock_credits);
        $this->assertDatabaseHas('cnic_records', ['user_id' => $male->id]);

        // 3. Another active user cannot use the same CNIC
        $otherFemale = $this->createUser(User::ROLE_USER, 'female');
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/users/{$otherFemale->id}/cnic", [
                'cnic_number' => '3520212345671',
            ])
            ->assertStatus(Response::HTTP_UNPROCESSABLE_ENTITY)
            ->assertJsonPath('error_code', 'DUPLICATE_CNIC_ACTIVE_USER');

        // 4. Female deletes her account -> CNIC record stays in DB with user_id = null
        $this->actingAs($female, 'sanctum')
            ->deleteJson('/api/auth/account', ['password' => 'SecretPass123'])
            ->assertStatus(Response::HTTP_OK);

        $this->assertDatabaseMissing('users', ['id' => $female->id]);
        $preservedRecord = CnicRecord::where('cnic_masked', '35202-*******-1')->first();
        $this->assertNotNull($preservedRecord);
        $this->assertNull($preservedRecord->user_id);
        $this->assertNotNull($preservedRecord->free_credit_granted_at);
        $this->assertNotNull($preservedRecord->last_user_deleted_at);

        // 5. Re-using the deleted account's CNIC is blocked unless Admin explicitly allows re-link (and 0 free credits granted)
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/users/{$otherFemale->id}/cnic", [
                'cnic_number' => '35202-1234567-1',
            ])
            ->assertStatus(Response::HTTP_UNPROCESSABLE_ENTITY)
            ->assertJsonPath('error_code', 'DUPLICATE_CNIC_DELETED_USER');

        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/users/{$otherFemale->id}/cnic", [
                'cnic_number' => '35202-1234567-1',
                'allow_relink_deleted' => true,
            ])
            ->assertStatus(Response::HTTP_OK)
            ->assertJsonPath('data.relinked_from_deleted', true)
            ->assertJsonPath('data.bonus_granted', false)
            ->assertJsonPath('data.unlock_credits', 0);
    }

    public function test_admin_can_discontinue_free_credits_and_assign_single_or_bulk_credits(): void
    {
        $admin = $this->createUser(User::ROLE_ADMIN, 'male', false);

        // Disable free CNIC credit policy
        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/credits/settings', [
                'free_cnic_credit_mode' => SystemSetting::MODE_OFF,
                'free_cnic_credit_amount' => 1,
            ])
            ->assertStatus(Response::HTTP_OK);

        $female1 = $this->createUser(User::ROLE_USER, 'female');
        $female2 = $this->createUser(User::ROLE_USER, 'female');
        $male1 = $this->createUser(User::ROLE_USER, 'male');

        // Save CNICs while promo is OFF -> 0 credits awarded
        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/users/{$female1->id}/cnic", ['cnic_number' => '35202-1111111-1'])
            ->assertStatus(Response::HTTP_OK)
            ->assertJsonPath('data.bonus_granted', false);

        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/users/{$male1->id}/cnic", ['cnic_number' => '35202-2222222-1'])
            ->assertStatus(Response::HTTP_OK)
            ->assertJsonPath('data.bonus_granted', false);

        // Bulk grant eligible female CNIC users with 0 credits
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/credits/bulk-grant', [
                'mode' => 'cnic_zero_female',
                'amount' => 1,
            ])
            ->assertStatus(Response::HTTP_OK)
            ->assertJsonPath('data.updated_count', 1)
            ->assertJsonPath('data.total_credits_granted', 1);

        $this->assertEquals(1, $female1->fresh()->unlock_credits);
        $this->assertEquals(0, $male1->fresh()->unlock_credits);
        $this->assertEquals(0, $female2->fresh()->unlock_credits);

        // Multi-select bulk grant + single user adjust (advance payment)
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/credits/bulk-grant', [
                'mode' => 'selected',
                'amount' => 2,
                'user_ids' => [$female2->id, $male1->id],
                'notes' => 'Promo grant',
            ])
            ->assertStatus(Response::HTTP_OK)
            ->assertJsonPath('data.updated_count', 2)
            ->assertJsonPath('data.total_credits_granted', 4);

        $this->assertEquals(2, $female2->fresh()->unlock_credits);
        $this->assertEquals(2, $male1->fresh()->unlock_credits);

        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/users/{$male1->id}/credits", [
                'delta' => 3,
                'notes' => 'Advance bundle Rs. 2,500',
            ])
            ->assertStatus(Response::HTTP_OK)
            ->assertJsonPath('data.unlock_credits', 5);
    }

    public function test_sender_can_unlock_accepted_proposal_with_credit_and_complete_otp(): void
    {
        $sender = $this->createUser(User::ROLE_USER, 'female');
        $receiver = $this->createUser(User::ROLE_USER, 'male');

        // Give sender 1 credit
        $sender->update(['unlock_credits' => 1]);

        $rishtaRequest = RishtaRequest::create([
            'request_code' => 'REQ-CRED01',
            'sender_id' => $sender->id,
            'receiver_id' => $receiver->id,
            'status' => RishtaRequest::STATUS_ACCEPTED,
            'admin_status' => RishtaRequest::ADMIN_STATUS_APPROVED,
        ]);

        // Sender checks unlock status -> sees 1 credit and is_paid = false
        $this->actingAs($sender, 'sanctum')
            ->getJson("/api/requests/{$rishtaRequest->request_code}/unlock/status")
            ->assertStatus(Response::HTTP_OK)
            ->assertJsonPath('data.is_paid', false)
            ->assertJsonPath('data.my_credits', 1);

        // Receiver cannot spend sender's credit
        $this->actingAs($receiver, 'sanctum')
            ->postJson("/api/requests/{$rishtaRequest->request_code}/unlock/use-credit")
            ->assertStatus(Response::HTTP_FORBIDDEN);

        // Sender applies 1 credit
        $this->actingAs($sender, 'sanctum')
            ->postJson("/api/requests/{$rishtaRequest->request_code}/unlock/use-credit")
            ->assertStatus(Response::HTTP_OK)
            ->assertJsonPath('data.is_paid', true)
            ->assertJsonPath('data.unlocked_via_credit', true)
            ->assertJsonPath('data.my_credits', 0);

        $this->assertEquals(0, $sender->fresh()->unlock_credits);
        $this->assertDatabaseHas('contact_unlocks', [
            'rishta_request_id' => $rishtaRequest->id,
            'payment_id' => null,
            'unlocked_via_credit' => true,
        ]);

        // Cannot initiate Rs. 2500 payment after credit unlock
        $this->actingAs($sender, 'sanctum')
            ->postJson("/api/requests/{$rishtaRequest->request_code}/payment/initiate")
            ->assertStatus(Response::HTTP_BAD_REQUEST)
            ->assertJsonPath('error_code', 'PAYMENT_ALREADY_COMPLETED');

        // Both parties can send OTP now (MockSmsService in testing)
        $this->actingAs($sender, 'sanctum')
            ->postJson("/api/requests/{$rishtaRequest->request_code}/otp/send", [
                'phone' => '03001234567',
            ])
            ->assertStatus(Response::HTTP_OK);

        $this->actingAs($receiver, 'sanctum')
            ->postJson("/api/requests/{$rishtaRequest->request_code}/otp/send", [
                'phone' => '03007654321',
            ])
            ->assertStatus(Response::HTTP_OK);

        // Verify another request fails when sender has 0 credits
        $secondReceiver = $this->createUser(User::ROLE_USER, 'male');
        $secondRequest = RishtaRequest::create([
            'request_code' => 'REQ-CRED02',
            'sender_id' => $sender->id,
            'receiver_id' => $secondReceiver->id,
            'status' => RishtaRequest::STATUS_ACCEPTED,
            'admin_status' => RishtaRequest::ADMIN_STATUS_APPROVED,
        ]);

        $this->actingAs($sender, 'sanctum')
            ->postJson("/api/requests/{$secondRequest->request_code}/unlock/use-credit")
            ->assertStatus(Response::HTTP_UNPROCESSABLE_ENTITY)
            ->assertJsonPath('error_code', 'INSUFFICIENT_CREDITS');
    }
}
