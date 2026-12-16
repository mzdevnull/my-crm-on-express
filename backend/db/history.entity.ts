import { Entity, Column, PrimaryGeneratedColumn } from "typeorm";
@Entity()
export class History {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column("varchar",)
  username!: string;

  
}
