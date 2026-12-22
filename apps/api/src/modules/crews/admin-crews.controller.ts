import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createCrewSchema,
  updateCrewSchema,
  uuidSchema,
  type CreateCrewInput,
  type UpdateCrewInput,
} from '@media-booking/shared';
import { CurrentUser, type AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { RequestWithId } from '../../common/interceptors/request-id.interceptor';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CrewsService } from './crews.service';

@ApiTags('Admin — Crews')
@ApiBearerAuth('access-token')
@Roles('ADMIN')
@Controller('admin/crews')
export class AdminCrewsController {
  constructor(private readonly crewsService: CrewsService) {}

  @Get()
  @ApiOperation({ summary: 'Danh sách các ekip hiện có (mặc định 2 ekip, hỗ trợ mở rộng)' })
  list() {
    return this.crewsService.listAllCrews();
  }

  @Post()
  @ApiOperation({ summary: 'Thêm ekip mới (tự động tăng sức chứa đặt lịch)' })
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body(new ZodValidationPipe(createCrewSchema)) body: CreateCrewInput,
    @Req() req: RequestWithId,
  ) {
    return this.crewsService.createCrew(actor, body, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Cập nhật thông tin hoặc bật/tắt hoạt động ekip' })
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(updateCrewSchema)) body: UpdateCrewInput,
    @Req() req: RequestWithId,
  ) {
    return this.crewsService.updateCrew(actor, id, body, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }
}
