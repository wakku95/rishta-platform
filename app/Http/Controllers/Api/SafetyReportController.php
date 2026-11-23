<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\SafetyReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Validator;

class SafetyReportController extends Controller
{
    /**
     * Submit an in-app safety report or feedback concern.
     * Compliant with Google Play Child Safety Standards (CSAE / CSAM prevention).
     */
    public function store(Request $request): JsonResponse
    {
        $validator = Validator::make($request->all(), [
            'category' => 'required|string|max:64',
            'details' => 'required|string|min:5|max:2500',
            'reported_profile_code' => 'nullable|string|max:32',
            'reporter_contact' => 'nullable|string|max:128',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors' => $validator->errors(),
            ], 422);
        }

        $userId = auth('sanctum')->id() ?? auth()->id();

        $report = SafetyReport::create([
            'user_id' => $userId,
            'reported_profile_code' => $request->input('reported_profile_code'),
            'category' => $request->input('category'),
            'details' => $request->input('details'),
            'reporter_contact' => $request->input('reporter_contact') ?? (auth('sanctum')->user()?->email ?? null),
            'status' => 'pending',
            'ip_address' => $request->ip(),
            'user_agent' => $request->userAgent(),
        ]);

        // Log critical child safety alerts immediately
        if (str_contains(strtolower($report->category), 'child') || str_contains(strtolower($report->category), 'underage')) {
            Log::alert('CRITICAL CHILD SAFETY ALERT SUBMITTED:', [
                'report_id' => $report->id,
                'category' => $report->category,
                'profile_code' => $report->reported_profile_code,
                'reporter_contact' => $report->reporter_contact,
            ]);
        }

        // Send instant notification email to safety & support team
        try {
            $emailSubject = '[RaabtaNow Alert] New In-App Safety Report: ' . $report->category;
            $emailBody = "A new in-app safety report has been submitted.\n\n" .
                "Report ID: #{$report->id}\n" .
                "Category: {$report->category}\n" .
                "Reported Profile: " . ($report->reported_profile_code ? "Candidate #{$report->reported_profile_code}" : "General / App Feedback") . "\n" .
                "Reporter Contact: " . ($report->reporter_contact ?: "Not provided") . "\n" .
                "IP Address: {$report->ip_address}\n" .
                "Submitted At: " . now()->toDateTimeString() . "\n\n" .
                "--- Details ---\n" .
                "{$report->details}\n\n" .
                "Please investigate and take appropriate action within 24 hours in compliance with RaabtaNow Child Safety Standards.";

            Mail::raw($emailBody, function ($message) use ($emailSubject) {
                $message->to(['safety@raabtanow.com', 'support@raabtanow.com'])
                    ->subject($emailSubject);
            });
        } catch (\Throwable $e) {
            Log::error('Failed sending safety report notification email: ' . $e->getMessage());
        }

        return response()->json([
            'success' => true,
            'message' => 'Thank you. Your report has been securely registered. Our dedicated Child Safety and Moderation Team reviews all concerns within 24 hours.',
            'report_id' => $report->id,
        ], 201);
    }
}
