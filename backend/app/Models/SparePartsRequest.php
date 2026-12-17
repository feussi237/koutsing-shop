<?php

namespace App\Models;

use App\Enums\RequestStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SparePartsRequest extends Model
{
    protected $table = 'spare_parts_requests';

    protected $guarded = [];

    protected function casts(): array
    {
        return ['status' => RequestStatus::class, 'responded_at' => 'datetime'];
    }

    public function user(): BelongsTo { return $this->belongsTo(User::class); }
    public function responder(): BelongsTo { return $this->belongsTo(User::class, 'responded_by'); }
}
