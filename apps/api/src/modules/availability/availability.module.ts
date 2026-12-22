import { Module } from '@nestjs/common';
import { CrewsModule } from '../crews/crews.module';
import { ServicesModule } from '../services/services.module';
import { AdminAvailabilityController } from './admin-availability.controller';
import { AvailabilityController } from './availability.controller';
import { AvailabilityRepository } from './availability.repository';
import { AvailabilityService } from './availability.service';

@Module({
  imports: [CrewsModule, ServicesModule],
  controllers: [AvailabilityController, AdminAvailabilityController],
  providers: [AvailabilityRepository, AvailabilityService],
  exports: [AvailabilityService],
})
export class AvailabilityModule {}
