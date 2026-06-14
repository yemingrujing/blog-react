/**
 * 邮件发送服务
 *
 * 生产环境：用 Resend API（已在 package.json 列入 P2）
 * 开发/未配置：控制台打印邮件内容 + 直接返回链接（点击日志里的链接完成重置）
 */
interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const EMAIL_FROM = process.env.EMAIL_FROM ?? "MyBlog <noreply@myblog.local>";

/**
 * 发送邮件
 * - 已配置 RESEND_API_KEY：调用 Resend API
 * - 未配置：在服务端日志打印（开发模式，dev 模式链接可直接访问）
 */
export async function sendEmail(payload: EmailPayload): Promise<{ ok: boolean; error?: string }> {
  if (!RESEND_API_KEY) {
    // 开发期兜底：打印到日志
    console.log("\n📧 ========== 邮件（开发模式，未真实发送） ==========");
    console.log("收件人:", payload.to);
    console.log("主题:", payload.subject);
    // 把 HTML 里的链接打印出来方便直接点击
    const linkMatch = payload.html.match(/href="([^"]+)"/g);
    if (linkMatch) {
      console.log("链接:");
      linkMatch.forEach((l) => console.log("  ", l.replace('href="', "").replace('"', "")));
    }
    console.log("==================================================\n");
    return { ok: true };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error("[email] Resend API 失败:", res.status, err);
      return { ok: false, error: `Resend ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    console.error("[email] 发送失败:", err);
    return { ok: false, error: String(err) };
  }
}

/**
 * 密码重置邮件模板
 */
export function renderPasswordResetEmail(opts: {
  displayName: string;
  resetUrl: string;
  expiresInMinutes: number;
}): { subject: string; html: string } {
  return {
    subject: "重置你的 MyBlog 密码",
    html: `
      <div style="font-family: -apple-system, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #1F2937; margin-bottom: 16px;">你好，${escapeHtml(opts.displayName)}</h2>
        <p style="color: #4B5563; line-height: 1.6;">
          我们收到了你的密码重置请求。点击下方按钮重置你的密码：
        </p>
        <p style="margin: 32px 0;">
          <a href="${opts.resetUrl}" style="display: inline-block; background: #2563EB; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 500;">
            重置密码
          </a>
        </p>
        <p style="color: #6B7280; font-size: 14px; line-height: 1.6;">
          链接有效期 ${opts.expiresInMinutes} 分钟。如果你没有请求重置，请忽略此邮件。
        </p>
        <p style="color: #9CA3AF; font-size: 12px; margin-top: 32px; border-top: 1px solid #E5E7EB; padding-top: 16px;">
          如果按钮无法点击，复制以下链接到浏览器：<br>
          <a href="${opts.resetUrl}" style="color: #2563EB; word-break: break-all;">${opts.resetUrl}</a>
        </p>
      </div>
    `,
  };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}