import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { showcaseKey, showcaseSchema } from "@/lib/dashboard-preferences";
import { createAdminAuditLog, getRequestIpAddress } from "@/lib/admin-audit";

export async function PUT(request: Request) {
  const admin = await requireRole(["ADMIN"]);
  if (!admin) return NextResponse.json({ error: "Доступ заборонено" }, { status: 403 });
  const config = showcaseSchema.safeParse(await request.json().catch(() => null));
  if (!config.success) return NextResponse.json({ error: "Заповніть заголовок, опис і виберіть фото з медіабібліотеки або залиште поле фото порожнім." }, { status: 400 });
  const ids = [...new Set(config.data.slides.map(row => row.moduleId))];
  const count = await prisma.module.count({ where: { id: { in: ids }, isPublished: true } });
  if (count !== ids.length) return NextResponse.json({ error: "Виберіть опублікований урок для кожного слайда." }, { status: 400 });
  const key = showcaseKey;
  await prisma.appSetting.upsert({
    where: { key }, create: { key, value: config.data }, update: { value: config.data }
  });
  await createAdminAuditLog({
    actorId: admin.id, action: "portal-page.update", targetType: "portal-page",
    targetId: key, targetLabel: "Новинки на головній", summary: "Оновлено вітрину новинок на головній сторінці",
    ipAddress: getRequestIpAddress(request)
  });
  return NextResponse.json({ ok: true });
}
