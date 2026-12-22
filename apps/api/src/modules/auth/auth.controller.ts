import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  type ForgotPasswordInput,
  type LoginInput,
  type ResetPasswordInput,
} from '@media-booking/shared';
import type { Response } from 'express';
import { CurrentUser, type AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { CsrfOriginGuard } from '../../common/guards/csrf-origin.guard';
import type { RequestWithId } from '../../common/interceptors/request-id.interceptor';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AppConfigService } from '../../config/config.module';
import { AuthService } from './auth.service';

export const REFRESH_COOKIE_NAME = 'mb_refresh_token';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly config: AppConfigService,
  ) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiOperation({ summary: 'Đăng nhập tài khoản Admin / CSKH' })
  async login(
    @Body(new ZodValidationPipe(loginSchema)) body: LoginInput,
    @Req() req: RequestWithId,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.login(body, {
      userAgent: req.header('user-agent'),
      ipAddress: req.ip,
      requestId: req.requestId,
    });

    this.setRefreshCookie(res, result.refreshToken, result.refreshTokenExpiresAt);

    return {
      user: result.user,
      accessToken: result.accessToken,
      expiresInSeconds: result.accessTokenExpiresInSeconds,
    };
  }

  @Public()
  @UseGuards(CsrfOriginGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({ summary: 'Xoay vòng Refresh Token (HttpOnly Cookie) và cấp Access Token mới' })
  async refresh(
    @Req() req: RequestWithId,
    @Res({ passthrough: true }) res: Response,
  ) {
    const rawCookie = (req.cookies as Record<string, string | undefined> | undefined)?.[
      REFRESH_COOKIE_NAME
    ];
    try {
      const result = await this.authService.refresh(rawCookie, {
        userAgent: req.header('user-agent'),
        ipAddress: req.ip,
        requestId: req.requestId,
      });

      this.setRefreshCookie(res, result.refreshToken, result.refreshTokenExpiresAt);

      return {
        user: result.user,
        accessToken: result.accessToken,
        expiresInSeconds: result.accessTokenExpiresInSeconds,
      };
    } catch (error) {
      this.clearRefreshCookie(res);
      throw error;
    }
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Đăng xuất phiên hiện tại và xóa cookie' })
  async logout(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.logout(user);
    this.clearRefreshCookie(res);
    return result;
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Đăng xuất trên toàn bộ thiết bị' })
  async logoutAll(
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.authService.logoutAll(user);
    this.clearRefreshCookie(res);
    return result;
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 300_000 } })
  @ApiOperation({ summary: 'Gửi email yêu cầu đặt lại mật khẩu' })
  forgotPassword(
    @Body(new ZodValidationPipe(forgotPasswordSchema)) body: ForgotPasswordInput,
  ) {
    return this.authService.forgotPassword(body);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 300_000 } })
  @ApiOperation({ summary: 'Đặt lại mật khẩu mới bằng token từ email' })
  resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: ResetPasswordInput,
    @Req() req: RequestWithId,
  ) {
    return this.authService.resetPassword(body, {
      userAgent: req.header('user-agent'),
      ipAddress: req.ip,
      requestId: req.requestId,
    });
  }

  private setRefreshCookie(res: Response, token: string, expiresAt: Date): void {
    const domain = this.config.get('COOKIE_DOMAIN');
    res.cookie(REFRESH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: this.config.get('COOKIE_SECURE'),
      sameSite: this.config.get('COOKIE_SAME_SITE'),
      path: `/${this.config.get('API_PREFIX')}/auth`,
      expires: expiresAt,
      ...(domain ? { domain } : {}),
    });
  }

  private clearRefreshCookie(res: Response): void {
    const domain = this.config.get('COOKIE_DOMAIN');
    res.clearCookie(REFRESH_COOKIE_NAME, {
      httpOnly: true,
      secure: this.config.get('COOKIE_SECURE'),
      sameSite: this.config.get('COOKIE_SAME_SITE'),
      path: `/${this.config.get('API_PREFIX')}/auth`,
      ...(domain ? { domain } : {}),
    });
  }
}
