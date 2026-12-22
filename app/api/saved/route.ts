import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { savedItemSchema, savedKey } from "@/lib/dashboard-preferences";

export async function PUT(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Увійдіть у свій акаунт." }, { status: 401 });
  const body = await request.json().catch(() => null);
  const item = savedItemSchema.safeParse(body?.item);
  if (!item.success || typeof body?.saved !== "boolean") {
    return NextResponse.json({ error: "Перевірте посилання на матеріал." }, { status: 400 });
  }
  const key = savedKey(user.id, item.data);
  if (!body.saved) {
    await prisma.appSetting.deleteMany({ where: { key } });
  } else {
    const lesson = await prisma.module.findFirst({
      where: { id: item.data.moduleId, isPublished: true }, select: { id: true }
    });
    if (!lesson) return NextResponse.json({ error: "Цей урок недоступний." }, { status: 404 });
    await prisma.appSetting.upsert({
      where: { key }, create: { key, value: item.data }, update: { value: item.data }
    });
  }
  return NextResponse.json({ saved: body.saved });
}
