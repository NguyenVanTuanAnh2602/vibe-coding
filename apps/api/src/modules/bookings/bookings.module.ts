import { Module } from '@nestjs/common';
import { AvailabilityModule } from '../availability/availability.module';
import { CrewsModule } from '../crews/crews.module';
import { ServicesModule } from '../services/services.module';
import { AdminBookingsController } from './admin-bookings.controller';
import { BookingsController } from './bookings.controller';
import { BookingsRepository } from './bookings.repository';
import { BookingsService } from './bookings.service';

@Module({
  imports: [ServicesModule, CrewsModule, AvailabilityModule],
  controllers: [BookingsController, AdminBookingsController],
  providers: [BookingsRepository, BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}
