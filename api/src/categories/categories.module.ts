import { Module } from '@nestjs/common';
import { AdminCategoriesController } from './admin-categories.controller';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';
import { AdminServiceCategoriesController } from './admin-service-categories.controller';
import { ServiceCategoriesController } from './service-categories.controller';
import { ServiceCategoriesService } from './service-categories.service';

@Module({
  controllers: [
    CategoriesController,
    AdminCategoriesController,
    ServiceCategoriesController,
    AdminServiceCategoriesController,
  ],
  providers: [CategoriesService, ServiceCategoriesService],
})
export class CategoriesModule {}
