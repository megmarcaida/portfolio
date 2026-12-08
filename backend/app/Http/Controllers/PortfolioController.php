<?php
namespace App\Http\Controllers;
use App\Services\Portfolio;
use Illuminate\Http\JsonResponse;
final class PortfolioController
{
    public function __construct(private readonly Portfolio $portfolio) {}
    public function index(): JsonResponse { return response()->json($this->portfolio->all()); }
    public function profile(): JsonResponse { return response()->json($this->portfolio->all()['profile']); }
    public function projects(): JsonResponse { return response()->json($this->portfolio->all()['projects']); }
    public function show(string $slug): JsonResponse
    {
        $project = collect($this->portfolio->all()['projects'])->firstWhere('slug', $slug);
        abort_if($project === null, 404, 'Project not found.');
        return response()->json($project);
    }
    public function health(): JsonResponse { return response()->json(['status' => 'ok']); }
}
