<?php

namespace App\Services;

use Illuminate\Support\Facades\Validator;

final class Portfolio
{
    public function all(): array
    {
        $data = json_decode(file_get_contents(resource_path('data/portfolio.json')), true, flags: JSON_THROW_ON_ERROR);

        $validator = Validator::make($data, [
            'profile' => ['required', 'array'],
            'profile.name' => ['required', 'string'],
            'profile.title' => ['required', 'string'],
            'profile.location' => ['required', 'string'],
            'profile.email' => ['required', 'email'],
            'profile.linkedin' => ['required', 'url:http,https'],
            'profile.intro' => ['required', 'string'],
            'profile.about' => ['required', 'string'],
            'profile.languages' => ['required', 'array', 'min:1'],
            'profile.languages.*' => ['required', 'string'],
            'profile.resumeUrl' => ['nullable', 'url:http,https'],
            'projects' => ['required', 'array', 'min:1'],
            'projects.*.slug' => ['required', 'string', 'distinct', 'regex:/^[a-z0-9-]+$/'],
            'projects.*.name' => ['required', 'string'],
            'projects.*.summary' => ['required', 'string'],
            'projects.*.contribution' => ['present', 'nullable', 'string'],
            'projects.*.stack' => ['present', 'array'],
            'projects.*.stack.*' => ['required', 'string'],
            'projects.*.links' => ['present', 'array'],
            'projects.*.links.*.label' => ['required', 'string'],
            'projects.*.links.*.url' => ['required', 'url:http,https'],
            'experience' => ['required', 'array', 'min:1'],
            'experience.*.company' => ['required', 'string'],
            'experience.*.via' => ['nullable', 'string'],
            'experience.*.role' => ['required', 'string'],
            'experience.*.dates' => ['nullable', 'string'],
            'experience.*.description' => ['required', 'string'],
            'experience.*.highlights' => ['required', 'array'],
            'experience.*.highlights.*' => ['required', 'string'],
            'expertise' => ['required', 'array', 'min:1'],
            'expertise.*.name' => ['required', 'string'],
            'expertise.*.skills' => ['required', 'array', 'min:1'],
            'expertise.*.skills.*' => ['required', 'string'],
            'skillRatings' => ['sometimes', 'array', 'min:1'],
            'skillRatings.*.name' => ['required', 'string', 'distinct:strict'],
            'skillRatings.*.score' => ['present', 'nullable', 'integer', 'between:1,10'],
            'additional' => ['required', 'array', 'min:1'],
            'additional.*.name' => ['required', 'string'],
            'additional.*.description' => ['required', 'string'],
            'approach' => ['required', 'array', 'min:1'],
            'approach.*.name' => ['required', 'string'],
            'approach.*.description' => ['required', 'string'],
            'education' => ['required', 'array'],
            'education.degree' => ['required', 'string'],
            'education.focus' => ['required', 'string'],
            'education.school' => ['required', 'string'],
            'education.dates' => ['required', 'string'],
            'recognition' => ['required', 'array', 'min:1'],
            'recognition.*.year' => ['required', 'string'],
            'recognition.*.title' => ['required', 'string'],
            'recognition.*.description' => ['required', 'string'],
        ]);

        if ($validator->fails()) {
            throw new \RuntimeException('Portfolio source data is invalid. Run the content checks before deployment.');
        }

        return $data;
    }
}
