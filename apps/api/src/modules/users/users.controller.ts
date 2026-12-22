import { Body, Controller, Delete, Get, Param, Patch, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  changePasswordSchema,
  updateMyProfileSchema,
  uuidSchema,
  type ChangePasswordInput,
  type UpdateMyProfileInput,
} from '@media-booking/shared';
import { CurrentUser, type AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import type { RequestWithId } from '../../common/interceptors/request-id.interceptor';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { UsersService } from './users.service';

@ApiTags('Profile')
@ApiBearerAuth('access-token')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Lấy thông tin hồ sơ cá nhân hiện tại' })
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getMyProfile(user.id);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Cập nhật hồ sơ cá nhân' })
  updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(updateMyProfileSchema)) body: UpdateMyProfileInput,
  ) {
    return this.usersService.updateMyProfile(user.id, body);
  }

  @Patch('me/password')
  @ApiOperation({ summary: 'Đổi mật khẩu và thu hồi các phiên đăng nhập khác' })
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body(new ZodValidationPipe(changePasswordSchema)) body: ChangePasswordInput,
    @Req() req: RequestWithId,
  ) {
    return this.usersService.changeMyPassword(user, body, {
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  @Get('me/sessions')
  @ApiOperation({ summary: 'Danh sách phiên đăng nhập đang hoạt động' })
  listSessions(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.listMySessions(user);
  }

  @Delete('me/sessions/:id')
  @ApiOperation({ summary: 'Thu hồi một phiên đăng nhập cụ thể của bản thân' })
  revokeSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ZodValidationPipe(uuidSchema)) sessionId: string,
  ) {
    return this.usersService.revokeMySession(user, sessionId);
  }
}
