import { Module } from '@nestjs/common';
import { LocationsController } from './locations.controller';
import { AdminLocationsController } from './admin-locations.controller';
import { LocationsService } from './locations.service';

@Module({
  controllers: [LocationsController, AdminLocationsController],
  providers: [LocationsService],
})
export class LocationsModule {}
