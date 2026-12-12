<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_student_can_register_and_role_cannot_be_spoofed(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Aarav Sharma',
            'email' => 'aarav@studymate.test',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
            'institution' => 'IIT Delhi',
            'study_goal' => 'Data Structures & AI',
            'role' => 'admin',
        ]);

        $response->assertStatus(201)
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'user' => ['id', 'name', 'email', 'role', 'institution', 'study_goal'],
                    'token',
                    'token_type',
                ],
            ])
            ->assertJson([
                'success' => true,
                'message' => 'Registration successful.',
                'data' => [
                    'token_type' => 'Bearer',
                    'user' => [
                        'name' => 'Aarav Sharma',
                        'email' => 'aarav@studymate.test',
                        'role' => 'student',
                        'institution' => 'IIT Delhi',
                        'study_goal' => 'Data Structures & AI',
                    ],
                ],
            ]);

        $user = User::where('email', 'aarav@studymate.test')->firstOrFail();
        $this->assertSame('student', $user->role);
        $this->assertTrue(Hash::check('StrongPass123!', $user->password));
    }

    public function test_registration_validates_inputs_and_duplicate_email(): void
    {
        User::factory()->create(['email' => 'taken@studymate.test']);

        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'A',
            'email' => 'taken@studymate.test',
            'password' => '123',
            'password_confirmation' => '456',
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => 'Validation failed.',
            ])
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_student_can_login_access_me_and_logout_revokes_token(): void
    {
        $user = User::factory()->create([
            'email' => 'maya@studymate.test',
            'password' => 'SecretPass123!',
        ]);

        $loginResponse = $this->postJson('/api/v1/auth/login', [
            'email' => 'maya@studymate.test',
            'password' => 'SecretPass123!',
        ]);

        $loginResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Login successful.',
            ]);

        $token = $loginResponse->json('data.token');
        $this->assertNotEmpty($token);

        $meResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/auth/me');

        $meResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => $user->id,
                    'email' => 'maya@studymate.test',
                ],
            ]);

        $logoutResponse = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/logout');

        $logoutResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Logged out successfully.',
            ]);

        $this->assertDatabaseCount('personal_access_tokens', 0);

        app('auth')->forgetGuards();

        $afterLogout = $this->withHeader('Authorization', 'Bearer '.$token)
            ->getJson('/api/v1/auth/me');

        $afterLogout->assertStatus(401)
            ->assertJson([
                'success' => false,
                'message' => 'Unauthenticated.',
            ]);
    }

    public function test_login_fails_with_wrong_password(): void
    {
        User::factory()->create([
            'email' => 'maya@studymate.test',
            'password' => 'CorrectPass123!',
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'maya@studymate.test',
            'password' => 'WrongPassword!',
        ]);

        $response->assertStatus(422)
            ->assertJson([
                'success' => false,
                'message' => 'Validation failed.',
            ])
            ->assertJsonValidationErrors(['email']);
    }

    public function test_student_can_update_own_profile_and_cannot_use_another_students_email(): void
    {
        $studentA = User::factory()->create([
            'name' => 'Student A',
            'email' => 'studenta@studymate.test',
        ]);
        $studentB = User::factory()->create([
            'name' => 'Student B',
            'email' => 'studentb@studymate.test',
        ]);

        $tokenA = $studentA->createToken('test')->plainTextToken;

        // Attempt to take Student B's email or spoof id/role
        $conflictResponse = $this->withHeader('Authorization', 'Bearer '.$tokenA)
            ->putJson('/api/v1/profile', [
                'id' => $studentB->id,
                'role' => 'admin',
                'name' => 'Updated A',
                'email' => $studentB->email,
            ]);

        $conflictResponse->assertStatus(422)
            ->assertJsonValidationErrors(['email']);

        // Valid self update
        $updateResponse = $this->withHeader('Authorization', 'Bearer '.$tokenA)
            ->putJson('/api/v1/profile', [
                'id' => $studentB->id,
                'role' => 'admin',
                'name' => 'Student A Updated',
                'email' => 'studenta@studymate.test',
                'institution' => 'NIT Trichy',
                'study_goal' => 'Machine Learning',
            ]);

        $updateResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Profile updated successfully.',
                'data' => [
                    'id' => $studentA->id,
                    'name' => 'Student A Updated',
                    'role' => 'student',
                    'institution' => 'NIT Trichy',
                    'study_goal' => 'Machine Learning',
                ],
            ]);

        // Ensure Student B was completely untouched
        $this->assertSame('Student B', $studentB->fresh()->name);
    }

    public function test_student_can_update_password_and_other_tokens_are_revoked(): void
    {
        $user = User::factory()->create([
            'email' => 'pass@studymate.test',
            'password' => 'OldPassword123!',
        ]);

        $currentToken = $user->createToken('current')->plainTextToken;
        $otherToken = $user->createToken('other-device')->plainTextToken;

        $response = $this->withHeader('Authorization', 'Bearer '.$currentToken)
            ->putJson('/api/v1/profile/password', [
                'current_password' => 'OldPassword123!',
                'password' => 'NewPassword123!',
                'password_confirmation' => 'NewPassword123!',
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Password updated successfully.',
            ]);

        $this->assertTrue(Hash::check('NewPassword123!', $user->fresh()->password));
        $this->assertDatabaseCount('personal_access_tokens', 1);

        app('auth')->forgetGuards();

        $this->withHeader('Authorization', 'Bearer '.$otherToken)
            ->getJson('/api/v1/auth/me')
            ->assertStatus(401);

        $this->withHeader('Authorization', 'Bearer '.$currentToken)
            ->getJson('/api/v1/auth/me')
            ->assertStatus(200);
    }

    public function test_forgot_and_reset_password_flow(): void
    {
        Notification::fake();

        $user = User::factory()->create([
            'email' => 'reset@studymate.test',
            'password' => 'InitialPass123!',
        ]);

        $oldToken = $user->createToken('old')->plainTextToken;

        $forgotResponse = $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'reset@studymate.test',
        ]);

        $forgotResponse->assertStatus(200)
            ->assertJson(['success' => true]);

        $resetToken = null;
        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use (&$resetToken, $user): bool {
            $resetToken = $notification->token;
            $url = $notification->toMail($user)->actionUrl;

            return str_contains($url, '/reset-password?token='.$resetToken);
        });

        $this->assertNotNull($resetToken);

        $resetResponse = $this->postJson('/api/v1/auth/reset-password', [
            'token' => $resetToken,
            'email' => 'reset@studymate.test',
            'password' => 'BrandNewPass123!',
            'password_confirmation' => 'BrandNewPass123!',
        ]);

        $resetResponse->assertStatus(200)
            ->assertJson(['success' => true]);

        $this->assertTrue(Hash::check('BrandNewPass123!', $user->fresh()->password));

        // Old API token must be revoked after password reset
        app('auth')->forgetGuards();
        $this->withHeader('Authorization', 'Bearer '.$oldToken)
            ->getJson('/api/v1/auth/me')
            ->assertStatus(401);

        // Login with new password succeeds
        $this->postJson('/api/v1/auth/login', [
            'email' => 'reset@studymate.test',
            'password' => 'BrandNewPass123!',
        ])->assertStatus(200);
    }
}
