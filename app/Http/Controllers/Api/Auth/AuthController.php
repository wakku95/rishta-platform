<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Requests\Auth\RegisterRequest;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Traits\ApiResponse;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class AuthController extends Controller
{
    use ApiResponse;

    /**
     * Handle user registration.
     */
    public function register(RegisterRequest $request): JsonResponse
    {
        $user = User::create([
            'name' => $request->validated('name'),
            'email' => $request->validated('email'),
            'phone' => $request->validated('phone'),
            'password' => Hash::make($request->validated('password')),
            'role' => 'user',
            'status' => 'active',
        ]);

        try {
            event(new Registered($user));
        } catch (\Throwable $e) {
            Log::warning('Verification email dispatch failed during registration: ' . $e->getMessage(), [
                'user_id' => $user->id,
                'email' => $user->email,
            ]);
        }

        Auth::guard('web')->login($user);
        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Registration successful. Please verify your email address.',
            'data' => (new UserResource($user))->additional(['token' => $token]),
            'token' => $token,
            'access_token' => $token,
            'user' => new UserResource($user),
        ], Response::HTTP_CREATED);
    }

    /**
     * Handle user login.
     */
    public function login(LoginRequest $request): JsonResponse
    {
        $credentials = $request->only('email', 'password');
        $remember = $request->boolean('remember');

        if (!Auth::guard('web')->attempt($credentials, $remember)) {
            return $this->errorResponse(
                'Invalid credentials.',
                ['email' => ['The provided credentials do not match our records.']],
                Response::HTTP_UNPROCESSABLE_ENTITY,
                'INVALID_CREDENTIALS'
            );
        }

        $user = Auth::guard('web')->user();

        if ($user->status === 'suspended') {
            Auth::guard('web')->logout();
            if ($request->hasSession()) {
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            return $this->errorResponse(
                'Your account has been suspended.',
                [],
                Response::HTTP_FORBIDDEN,
                'ACCOUNT_SUSPENDED'
            );
        }

        if ($request->hasSession()) {
            $request->session()->regenerate();
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'success' => true,
            'message' => 'Logged in successfully.',
            'data' => (new UserResource($user))->additional(['token' => $token]),
            'token' => $token,
            'access_token' => $token,
            'user' => new UserResource($user),
        ]);
    }

    /**
     * Handle user logout.
     */
    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();

        if (Auth::guard('sanctum')->check()) {
            Auth::guard('sanctum')->forgetUser();
        }

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return $this->successResponse(null, 'Logged out successfully.');
    }

    /**
     * Get the authenticated user.
     */
    public function me(Request $request): JsonResponse
    {
        return $this->successResponse(
            new UserResource($request->user()),
            'User profile retrieved.'
        );
    }

    /**
     * Update user contact phone/WhatsApp number.
     */
    public function updatePhone(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'phone' => ['required', 'string', 'max:25', 'regex:/^[0-9+\-\s()]{7,25}$/'],
        ], [
            'phone.required' => 'Please provide a valid phone or WhatsApp number.',
            'phone.regex' => 'Please enter a valid mobile or WhatsApp number (7 to 25 digits).',
        ]);

        $user = $request->user();
        $user->update([
            'phone' => trim($validated['phone']),
        ]);

        return $this->successResponse(
            new UserResource($user->fresh()),
            'Contact phone number updated successfully.'
        );
    }
}
