<?php

$origins = array_values(array_filter(array_map(
    static fn (string $origin): string => rtrim(trim($origin), '/'),
    explode(',', env('FRONTEND_URLS', 'http://localhost:5173')),
)));

return [
    'paths' => ['api/*'],
    'allowed_methods' => ['GET', 'HEAD', 'OPTIONS'],
    'allowed_origins' => [],
    'allowed_origins_patterns' => array_map(
        static fn (string $origin): string => '/^'.preg_quote($origin, '/').'$/',
        $origins,
    ),
    'allowed_headers' => ['Accept', 'Content-Type'],
    'exposed_headers' => [],
    'max_age' => 3600,
    'supports_credentials' => false,
];
