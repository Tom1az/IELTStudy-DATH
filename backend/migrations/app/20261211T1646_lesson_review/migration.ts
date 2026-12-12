#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/2548419a316991fbbaba314e5abf94fd181495b31ff1fdc62b3673306581759b/contract';
import startContract from '../../snapshots/2548419a316991fbbaba314e5abf94fd181495b31ff1fdc62b3673306581759b/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/b6ff7cdb3dca2c028fbd8524d5b51f310b942003070ee7c5415cb581fbcb96ab/contract';
import endContract from '../../snapshots/b6ff7cdb3dca2c028fbd8524d5b51f310b942003070ee7c5415cb581fbcb96ab/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'lessons',
        column: col('review_feedback', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'lessons',
        column: col('status', 'text', {
          notNull: true,
          default: lit('published'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'lessons',
        column: col('submitted_at', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-temporal@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'lessons',
        constraint: 'lessons_rejection_has_feedback_2718b32d',
        expression: "status <> 'rejected' OR review_feedback IS NOT NULL",
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'lessons',
        constraint: 'lessons_status_check_65eb6b7f',
        expression: `"status" IN ('published', 'draft', 'pending_review', 'rejected')`,
      }),
      this.createIndex({
        schema: 'public',
        table: 'lessons',
        index: 'lessons_status_idx_e98638ab',
        columns: ['status'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
