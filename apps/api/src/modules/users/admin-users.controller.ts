import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  adminCreateUserSchema,
  adminListUsersQuerySchema,
  adminUpdateUserStatusSchema,
  uuidSchema,
  type AdminCreateUserInput,
  type AdminListUsersQuery,
  type AdminUpdateUserStatusInput,
} from '@media-booking/shared';
import { CurrentUser, type AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import type { RequestWithId } from '../../common/interceptors/request-id.interceptor';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { UsersService } from './users.service';

@ApiTags('Admin — Users')
@ApiBearerAuth('access-token')
@Roles('ADMIN')
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOperation({ summary: 'Danh sách tài khoản quản trị / CSKH (phân trang)' })
  list(
    @Query(new ZodValidationPipe(adminListUsersQuerySchema)) query: AdminListUsersQuery,
  ) {
    return this.usersService.listAdminUsers(query);
  }

  @Post()
  @ApiOperation({ summary: 'Tạo hoặc mời tài khoản Admin / CSKH mới' })
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body(new ZodValidationPipe(adminCreateUserSchema)) body: AdminCreateUserInput,
    @Req() req: RequestWithId,
  ) {
    return this.usersService.createAdminUser(actor, body, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Khóa hoặc kích hoạt lại tài khoản Admin / CSKH' })
  updateStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) targetId: string,
    @Body(new ZodValidationPipe(adminUpdateUserStatusSchema)) body: AdminUpdateUserStatusInput,
    @Req() req: RequestWithId,
  ) {
    return this.usersService.updateUserStatus(actor, targetId, body, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }
}
