import { IsUUID } from 'class-validator';

export class MergeTicketsDto {
  @IsUUID()
  source_ticket_id: string;

  @IsUUID()
  target_ticket_id: string;
}
