<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\Auth\UserDeletionService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminUserController extends Controller
{
    use ApiResponse;

    /**
     * List paginated users with filters.
     */
    public function index(Request $request): JsonResponse
    {
        $query = User::query()->with([
            'profile:id,user_id,profile_code,gender,city,profile_status',
            'cnicRecord:id,user_id,cnic_masked,holder_type,guardian_relation,free_credit_granted_at',
            'cnicRecords:id,user_id,cnic_masked,holder_type,guardian_relation,free_credit_granted_at',
        ]);

        // Search name, email, or phone
        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        // Status filter (active, suspended)
        if ($status = $request->input('status')) {
            if (in_array($status, ['active', 'suspended'])) {
                $query->where('status', $status);
            }
        }

        // Role filter (user, staff, admin)
        if ($role = $request->input('role')) {
            if (in_array($role, ['user', 'staff', 'admin'])) {
                $query->where('role', $role);
            }
        }

        $perPage = min((int) $request->input('per_page', 15), 50);
        $users = $query->latest()->paginate($perPage);

        $users->getCollection()->each(function (User $u) {
            if (!$u->cnicRecord && $u->cnicRecords->isNotEmpty()) {
                $u->setRelation('cnicRecord', $u->cnicRecords->first());
            }
        });

        return $this->successResponse($users, 'Users list retrieved.');
    }

    /**
     * Get full user detail.
     */
    public function show(int $id): JsonResponse
    {
        $user = User::with([
            'profile',
            'cnicRecord',
            'cnicRecords',
            'creditTransactions' => fn ($q) => $q->latest()->limit(15),
            'sentRequests.receiver:id,name,email',
            'receivedRequests.sender:id,name,email',
            'payments',
        ])->find($id);

        if (!$user) {
            return $this->errorResponse('User not found.', [], Response::HTTP_NOT_FOUND, 'USER_NOT_FOUND');
        }

        $resolvedCnic = $user->resolvedCnicRecord();
        if (!$user->cnicRecord && $resolvedCnic) {
            $user->setRelation('cnicRecord', $resolvedCnic);
        }

        $payload = $user->toArray();
        if ($resolvedCnic) {
            $payload['cnic_record']['cnic_formatted'] = $resolvedCnic->decryptFormatted();
            $payload['cnic_record']['linked_users_count'] = $resolvedCnic->linkedUsers()->count();
        }

        return $this->successResponse($payload, 'User details retrieved.');
    }

    /**
     * Suspend / Block user.
     */
    public function suspend(Request $request, int $id): JsonResponse
    {
        $user = User::find($id);

        if (!$user) {
            return $this->errorResponse('User not found.', [], Response::HTTP_NOT_FOUND, 'USER_NOT_FOUND');
        }

        // Prevent admin from suspending themselves
        if ($request->user()->id === $user->id) {
            return $this->errorResponse('You cannot suspend your own administrative account.', [], Response::HTTP_UNPROCESSABLE_ENTITY, 'SELF_ACTION_FORBIDDEN');
        }

        $user->update(['status' => 'suspended']);

        // Revoke Sanctum tokens if any exist
        $user->tokens()->delete();

        return $this->successResponse([
            'id' => $user->id,
            'name' => $user->name,
            'status' => $user->status,
        ], "User [{$user->name}] has been suspended.");
    }

    /**
     * Activate / Unblock user.
     */
    public function activate(Request $request, int $id): JsonResponse
    {
        $user = User::find($id);

        if (!$user) {
            return $this->errorResponse('User not found.', [], Response::HTTP_NOT_FOUND, 'USER_NOT_FOUND');
        }

        $user->update(['status' => 'active']);

        return $this->successResponse([
            'id' => $user->id,
            'name' => $user->name,
            'status' => $user->status,
        ], "User [{$user->name}] has been reactivated.");
    }

    /**
     * Toggle or update user role (admin / staff / user).
     */
    public function updateRole(Request $request, int $id): JsonResponse
    {
        if (!$request->user()->isAdmin()) {
            return $this->errorResponse('Only Super Admin can change user roles.', [], Response::HTTP_FORBIDDEN, 'UNAUTHORIZED');
        }

        $request->validate([
            'role' => 'required|in:admin,staff,user',
        ]);

        $user = User::find($id);

        if (!$user) {
            return $this->errorResponse('User not found.', [], Response::HTTP_NOT_FOUND, 'USER_NOT_FOUND');
        }

        // Prevent removing own admin privileges
        if ($request->user()->id === $user->id && $request->input('role') !== 'admin') {
            return $this->errorResponse('You cannot demote your own account from admin.', [], Response::HTTP_UNPROCESSABLE_ENTITY, 'SELF_ACTION_FORBIDDEN');
        }

        $user->update(['role' => $request->input('role')]);

        return $this->successResponse([
            'id' => $user->id,
            'name' => $user->name,
            'role' => $user->role,
        ], "User [{$user->name}] role updated to [{$user->role}].");
    }

    /**
     * Delete user and cascade data.
     */
    public function destroy(Request $request, int $id, UserDeletionService $deletionService): JsonResponse
    {
        if (!$request->user()->isAdmin()) {
            return $this->errorResponse('Only Super Admin can delete users.', [], Response::HTTP_FORBIDDEN, 'UNAUTHORIZED');
        }

        $user = User::find($id);

        if (!$user) {
            return $this->errorResponse('User not found.', [], Response::HTTP_NOT_FOUND, 'USER_NOT_FOUND');
        }

        if ($request->user()->id === $user->id) {
            return $this->errorResponse('You cannot delete your own account.', [], Response::HTTP_UNPROCESSABLE_ENTITY, 'SELF_ACTION_FORBIDDEN');
        }

        $name = $user->name;
        $deletionService->deleteUser($user);

        return $this->successResponse(null, "User [{$name}] has been permanently deleted.");
    }
}
