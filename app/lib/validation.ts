/**
 * Zod 校验 schemas
 * 对应计划书 §5.2.2
 */
import { z } from "zod";

export const RegisterSchema = z.object({
  email: z.string().email("邮箱格式不正确"),
  username: z
    .string()
    .min(3, "用户名至少 3 个字符")
    .max(30, "用户名最多 30 个字符")
    .regex(/^[a-zA-Z0-9_-]+$/, "用户名只能包含字母、数字、下划线、连字符"),
  displayName: z.string().min(1, "昵称不能为空").max(50, "昵称最多 50 个字符"),
  password: z.string().min(8, "密码至少 8 个字符").max(100, "密码最多 100 个字符"),
});

export const LoginSchema = z.object({
  emailOrUsername: z.string().min(1, "请输入邮箱或用户名"),
  password: z.string().min(1, "请输入密码"),
});

export const CommentSchema = z.object({
  content: z.string().min(2, "评论至少 2 个字").max(1000, "评论最多 1000 字"),
});

export const ProfileSchema = z.object({
  displayName: z.string().min(1).max(50),
  bio: z.string().max(500).optional(),
});

export const PasswordChangeSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8, "新密码至少 8 个字符"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "两次输入的新密码不一致",
    path: ["confirmPassword"],
  });

// 重置密码（凭 token）：用户未登录，没有 currentPassword
export const ResetPasswordSchema = z
  .object({
    newPassword: z.string().min(8, "新密码至少 8 个字符"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "两次输入的新密码不一致",
    path: ["confirmPassword"],
  });