<?php

namespace Tests\Feature;

use Tests\TestCase;

final class PortfolioTest extends TestCase
{
    public function test_portfolio_and_project_endpoints_return_source_content(): void
    {
        $source = json_decode(file_get_contents(resource_path('data/portfolio.json')), true);

        $this->getJson('/api/v1/portfolio')
            ->assertOk()
            ->assertExactJson($source)
            ->assertJsonMissingPath('profile.phone');
        $this->getJson('/api/v1/projects')->assertOk()->assertJsonCount(6);
        $this->getJson('/api/v1/projects/emerion')->assertOk()->assertJsonPath('name', 'Emerion');
        $this->getJson('/api/v1/profile')->assertOk()->assertJsonPath('name', 'El Miguel A. Marcaida');
        $this->getJson('/api/v1/health')->assertOk()->assertExactJson(['status' => 'ok']);
    }

    public function test_missing_project_is_a_json_404(): void
    {
        $this->getJson('/api/v1/projects/unknown')
            ->assertNotFound()
            ->assertJsonPath('message', 'Project not found.');
    }

    public function test_api_has_no_write_endpoints(): void
    {
        $payload = ['name' => 'Not accepted'];

        $this->postJson('/api/v1/projects', $payload)->assertMethodNotAllowed();
        $this->putJson('/api/v1/projects/emerion', $payload)->assertMethodNotAllowed();
        $this->patchJson('/api/v1/projects/emerion', $payload)->assertMethodNotAllowed();
        $this->deleteJson('/api/v1/projects/emerion')->assertMethodNotAllowed();
    }

    public function test_api_rate_limit(): void
    {
        for ($request = 0; $request < 60; $request++) {
            $this->getJson('/api/v1/health')->assertOk();
        }

        $this->getJson('/api/v1/health')->assertTooManyRequests();
    }

    public function test_cors_only_allows_configured_origins_without_credentials(): void
    {
        $this->withHeaders(['Origin' => 'http://localhost:5173'])
            ->getJson('/api/v1/profile')
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
            ->assertHeaderMissing('Access-Control-Allow-Credentials');

        $this->withHeaders(['Origin' => 'https://untrusted.example'])
            ->getJson('/api/v1/profile')
            ->assertHeaderMissing('Access-Control-Allow-Origin')
            ->assertHeaderMissing('Access-Control-Allow-Credentials');
    }

    public function test_cors_preflight_allows_read_only_requests(): void
    {
        $this->withHeaders([
            'Origin' => 'http://localhost:5173',
            'Access-Control-Request-Method' => 'GET',
            'Access-Control-Request-Headers' => 'Accept',
        ])->options('/api/v1/portfolio')
            ->assertNoContent()
            ->assertHeader('Access-Control-Allow-Origin', 'http://localhost:5173')
            ->assertHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS')
            ->assertHeaderMissing('Access-Control-Allow-Credentials');
    }
}
