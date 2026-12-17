import { ArrowLeft, Heart, TriangleAlert } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import room from "../../../public/box/room.webp";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { coupleNamesOf } from "../../content";
import { supabaseEnv } from "../../lib/supabase-env";
import { getWedding } from "../../lib/supabase";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  const coupleNames = coupleNamesOf(await getWedding());

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 bg-muted p-4 md:p-10">
      <Card className="w-full max-w-sm overflow-hidden p-0 md:max-w-4xl">
        <CardContent className="grid p-0 md:grid-cols-2">
          <div className="flex flex-col gap-8 p-6 sm:p-8 md:p-10">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Heart className="size-4" />
              </span>
              <div className="grid leading-tight">
                <span className="font-semibold">{coupleNames}</span>
                <span className="text-sm text-muted-foreground">Wedding site</span>
              </div>
            </div>

            <div className="grid gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
              <p className="text-muted-foreground">
                Sign in to edit the invitation and see who has replied.
              </p>
            </div>

            {supabaseEnv() ? (
              <LoginForm />
            ) : (
              <Alert variant="destructive">
                <TriangleAlert />
                <AlertTitle>Supabase isn’t connected yet</AlertTitle>
                <AlertDescription>
                  Add the keys from .env.example to .env, then restart the server.
                </AlertDescription>
              </Alert>
            )}
          </div>

          <div className="relative hidden bg-muted md:block">
            <Image src={room} alt="" fill unoptimized preload placeholder="blur"
              className="object-cover" />
          </div>
        </CardContent>
      </Card>

      <Button variant="link" asChild className="text-muted-foreground">
        <Link href="/">
          <ArrowLeft />
          Back to the invitation
        </Link>
      </Button>
    </main>
  );
}
