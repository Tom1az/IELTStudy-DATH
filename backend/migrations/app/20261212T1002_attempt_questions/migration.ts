#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1ed893c04c3ae770988f9892e614ac834914fea2e4460d2d1a53cf72a86fb142/contract';
import endContract from '../../snapshots/1ed893c04c3ae770988f9892e614ac834914fea2e4460d2d1a53cf72a86fb142/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/b6ff7cdb3dca2c028fbd8524d5b51f310b942003070ee7c5415cb581fbcb96ab/contract';
import startContract from '../../snapshots/b6ff7cdb3dca2c028fbd8524d5b51f310b942003070ee7c5415cb581fbcb96ab/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'quiz_attempts',
        column: col('question_ids', 'jsonb', { codecRef: { codecId: 'pg/jsonb@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
