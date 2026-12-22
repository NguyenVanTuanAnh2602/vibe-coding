import { Module } from '@nestjs/common';
import { AdminCrewsController } from './admin-crews.controller';
import { CrewsRepository } from './crews.repository';
import { CrewsService } from './crews.service';

@Module({
  controllers: [AdminCrewsController],
  providers: [CrewsRepository, CrewsService],
  exports: [CrewsService],
})
export class CrewsModule {}
