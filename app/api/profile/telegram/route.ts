import { NextResponse } from "next/server";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { telegramUsernameField } from "@/lib/validators";

const telegramSchema = z.object({ telegramUsername: telegramUsernameField }).strict();

export async function PATCH(request: Request) {
  const user = await requireUser();
  if (!user) {
    return NextResponse.json({ error: "Не авторизовано" }, { status: 401 });
  }

  const parsed = telegramSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Перевірте ім’я користувача Telegram або посилання t.me." }, { status: 400 });
  }

  try {
    const profile = await prisma.user.update({
      where: { id: user.id },
      data: { telegramUsername: parsed.data.telegramUsername },
      select: { telegramUsername: true }
    });
    return NextResponse.json(profile);
  } catch {
    return NextResponse.json({ error: "Не вдалося зберегти контакт Telegram. Спробуйте ще раз." }, { status: 500 });
  }
}
