<?php

namespace Tests\Feature;

use App\Models\CandidateVerificationRequest;
use App\Models\Payment;
use App\Models\Profile;
use App\Models\ProfileVerification;
use App\Models\RishtaRequest;
use App\Models\Shortlist;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;
use Tests\TestCase;

class AccountDeletionTest extends TestCase
{
    use RefreshDatabase;

    protected function createCustomer(array $overrides = []): User
    {
        return User::factory()->create(array_merge([
            'role' => User::ROLE_USER,
            'status' => 'active',
            'password' => Hash::make('SecretPass123'),
        ], $overrides));
    }

    protected function createProfileFor(User $user, string $gender = 'male'): Profile
    {
        return Profile::create([
            'user_id' => $user->id,
            'profile_code' => 'RN-' . strtoupper(Str::random(6)),
            'gender' => $gender,
            'date_of_birth' => '1997-05-15',
            'religion' => 'Islam',
            'sect' => 'Sunni',
            'city' => 'Karachi',
            'education' => 'BS Computer Science',
            'profession' => 'Software Engineer',
            'marital_status' => 'never_married',
            'height' => 175,
            'managed_by' => 'self',
            'profile_status' => 'active',
        ]);
    }

    public function test_customer_can_delete_account_with_password_and_cascades_dependents_and_tokens(): void
    {
        Storage::fake('local');

        $customer = $this->createCustomer(['push_token' => 'ExponentPushToken[test123]']);
        $otherUser = $this->createCustomer(['email' => 'other@example.com']);

        $customerProfile = $this->createProfileFor($customer, 'male');
        $otherProfile = $this->createProfileFor($otherUser, 'female');

        Shortlist::create([
            'user_id' => $customer->id,
            'profile_id' => $otherProfile->id,
        ]);

        Storage::disk('local')->put('private/proposal_photos/sender.jpg', 'photo-bytes');
        Storage::disk('local')->put('private/receipts/receipt.jpg', 'receipt-bytes');
        Storage::disk('local')->put('private/verifications/front.jpg', 'front-bytes');
        Storage::disk('local')->put('verification_documents/links/tok123/selfie.jpg', 'selfie-bytes');

        $rishtaRequest = RishtaRequest::create([
            'request_code' => 'REQ-' . strtoupper(Str::random(6)),
            'sender_id' => $customer->id,
            'receiver_id' => $otherUser->id,
            'status' => RishtaRequest::STATUS_PENDING,
            'sender_photo_path' => 'private/proposal_photos/sender.jpg',
        ]);

        $payment = Payment::create([
            'payment_uuid' => (string) Str::uuid(),
            'rishta_request_id' => $rishtaRequest->id,
            'user_id' => $customer->id,
            'amount' => 2500,
            'currency' => 'PKR',
            'provider' => 'manual',
            'status' => 'pending',
            'receipt_path' => 'private/receipts/receipt.jpg',
        ]);

        $verification = ProfileVerification::create([
            'user_id' => $customer->id,
            'type' => ProfileVerification::TYPE_IDENTITY,
            'status' => ProfileVerification::STATUS_APPROVED,
            'document_front_path' => 'private/verifications/front.jpg',
            'submitted_at' => now(),
        ]);

        $candidateVerification = CandidateVerificationRequest::create([
            'token' => 'tok123',
            'candidate_type' => 'profile',
            'candidate_id' => $customerProfile->id,
            'candidate_code' => $customerProfile->profile_code,
            'document_type' => 'cnic',
            'status' => 'approved',
            'live_selfie_path' => 'verification_documents/links/tok123/selfie.jpg',
            'expires_at' => now()->addDays(7),
        ]);

        $plainTextToken = $customer->createToken('mobile-device')->plainTextToken;

        $response = $this->withHeader('Authorization', "Bearer {$plainTextToken}")
            ->deleteJson('/api/auth/account', [
                'password' => 'SecretPass123',
            ]);

        $response->assertStatus(Response::HTTP_OK)
            ->assertJson([
                'success' => true,
            ]);

        $this->assertDatabaseMissing('users', ['id' => $customer->id]);
        $this->assertDatabaseMissing('profiles', ['id' => $customerProfile->id]);
        $this->assertDatabaseMissing('shortlists', ['user_id' => $customer->id]);
        $this->assertDatabaseMissing('rishta_requests', ['id' => $rishtaRequest->id]);
        $this->assertDatabaseMissing('payments', ['id' => $payment->id]);
        $this->assertDatabaseMissing('profile_verifications', ['id' => $verification->id]);
        $this->assertDatabaseMissing('candidate_verification_requests', ['id' => $candidateVerification->id]);
        $this->assertDatabaseCount('personal_access_tokens', 0);

        Storage::disk('local')->assertMissing('private/proposal_photos/sender.jpg');
        Storage::disk('local')->assertMissing('private/receipts/receipt.jpg');
        Storage::disk('local')->assertMissing('private/verifications/front.jpg');
        Storage::disk('local')->assertMissing('verification_documents/links/tok123/selfie.jpg');

        // Confirm other user's account was not disturbed
        $this->assertDatabaseHas('users', ['id' => $otherUser->id]);
        $this->assertDatabaseHas('profiles', ['id' => $otherProfile->id]);

        // Clear cached guard state and verify the old mobile Bearer token now returns 401
        $this->app['auth']->forgetGuards();

        $this->withHeader('Authorization', "Bearer {$plainTextToken}")
            ->getJson('/api/auth/me')
            ->assertStatus(Response::HTTP_UNAUTHORIZED);
    }

    public function test_customer_cannot_delete_account_with_wrong_password(): void
    {
        $customer = $this->createCustomer();

        $response = $this->actingAs($customer, 'sanctum')
            ->deleteJson('/api/auth/account', [
                'password' => 'WrongPassword!',
            ]);

        $response->assertStatus(Response::HTTP_UNPROCESSABLE_ENTITY)
            ->assertJson([
                'success' => false,
                'error_code' => 'INVALID_PASSWORD',
            ]);

        $this->assertDatabaseHas('users', ['id' => $customer->id]);
    }

    public function test_admin_cannot_self_delete_via_customer_endpoint(): void
    {
        $admin = $this->createCustomer(['role' => User::ROLE_ADMIN]);

        $response = $this->actingAs($admin, 'sanctum')
            ->deleteJson('/api/auth/account', [
                'password' => 'SecretPass123',
            ]);

        $response->assertStatus(Response::HTTP_UNPROCESSABLE_ENTITY)
            ->assertJson([
                'success' => false,
                'error_code' => 'SELF_ACTION_FORBIDDEN',
            ]);

        $this->assertDatabaseHas('users', ['id' => $admin->id]);
    }

    public function test_admin_can_still_delete_customer_via_shared_service(): void
    {
        $admin = $this->createCustomer(['role' => User::ROLE_ADMIN]);
        $customer = $this->createCustomer();
        $profile = $this->createProfileFor($customer);

        $response = $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/admin/users/{$customer->id}");

        $response->assertStatus(Response::HTTP_OK)
            ->assertJson(['success' => true]);

        $this->assertDatabaseMissing('users', ['id' => $customer->id]);
        $this->assertDatabaseMissing('profiles', ['id' => $profile->id]);
    }
}
