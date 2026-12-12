<?php

namespace App\Exceptions;

use Symfony\Component\HttpKernel\Exception\HttpException;
use Throwable;

class AiIntegrationException extends HttpException
{
    public function __construct(string $message, int $statusCode = 502, ?Throwable $previous = null)
    {
        parent::__construct($statusCode, $message, $previous);
    }
}
