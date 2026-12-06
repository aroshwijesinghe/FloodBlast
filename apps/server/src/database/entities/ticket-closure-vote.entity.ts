import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { VerificationVote } from '@floodblast/shared-types';
import { Point } from 'geojson';
import { TicketEntity } from './ticket.entity';
import { UserEntity } from './user.entity';

@Entity('ticket_closure_votes')
@Index(['ticket_id', 'user_id'], { unique: true })
export class TicketClosureVoteEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ type: 'uuid' })
  ticket_id: string;

  @ManyToOne(() => TicketEntity)
  @JoinColumn({ name: 'ticket_id' })
  ticket: TicketEntity;

  @Index()
  @Column({ type: 'uuid' })
  user_id: string;

  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ type: 'enum', enum: VerificationVote })
  vote: VerificationVote;

  @Column({ type: 'geometry', spatialFeatureType: 'Point', srid: 4326 })
  voter_location: Point;

  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}