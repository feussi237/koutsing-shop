<?php

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;

/** A business-rule failure that is reported to the client with a stable machine-readable code. */
class ApiException extends Exception
{
    public function __construct(string $message, public readonly string $errorCode, public readonly int $status = 409, public readonly array $details = [])
    {
        parent::__construct($message);
    }

    public function render(): JsonResponse
    {
        return response()->json(array_filter([
            'message' => $this->getMessage(),
            'code' => $this->errorCode,
            'details' => $this->details ?: null,
        ]), $this->status);
    }
}
