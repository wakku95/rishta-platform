<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class OverseasContactOtpNotification extends Notification
{
    use Queueable;

    public function __construct(
        public string $otpCode,
        public string $whatsappNumber,
        public int $expiryMinutes,
        public string $requestCode
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject("Your Contact Unlock Code ({$this->otpCode}) — RaabtaNow")
            ->greeting("Assalam-o-Alaikum, {$notifiable->name}")
            ->line("You are confirming your international WhatsApp / mobile number (**{$this->whatsappNumber}**) for accepted proposal **#{$this->requestCode}**.")
            ->line("Your 6-digit RaabtaNow verification code is:")
            ->line("# **{$this->otpCode}**")
            ->line("This code is valid for **{$this->expiryMinutes} minutes**. Enter it in the Contact Unlock screen on RaabtaNow to confirm and share your WhatsApp & email with the matched family.")
            ->line("If you did not initiate this verification, please ignore this email.")
            ->salutation("With warm regards,\nThe RaabtaNow Team");
    }
}
