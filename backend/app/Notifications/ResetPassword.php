<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

// The email with the "choose a new password" link.
class ResetPassword extends Notification
{
    public function __construct(private string $token) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        // The details come after a #, because browsers never send that part to a server.
        // So the link does not end up in server logs.
        $link = config('app.frontend_url').'/reset-password#'.http_build_query([
            'token' => $this->token,
            'email' => $notifiable->email,
        ]);

        $minutes = config('auth.passwords.users.expire');

        return (new MailMessage)
            ->subject(__('Choose a new Reloop password'))
            ->greeting(__('Hello :name,', ['name' => $notifiable->name]))
            ->line(__('Someone asked for a new password for your Reloop account.'))
            ->action(__('Choose a new password'), $link)
            ->line(__('The link works for :count minutes, and only once.', ['count' => $minutes]))
            ->line(__('If it was not you, ignore this email. Your password stays the same.'))
            ->salutation('Reloop');
    }
}
