"use client";

import { completeFlowOrGetUrl } from "@/lib/actions/flow";
import { verifyTOTP } from "@/lib/actions/verify";
import { handleServerActionResponse } from "@/lib/client-utils";
import { useSettledAction } from "@/lib/settled-action";
import { LoginSettings } from "@zitadel/proto/zitadel/settings/v2/login_settings_pb";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Alert } from "./alert";
import { Button, ButtonVariants } from "./button";
import { CopyToClipboard } from "./copy-to-clipboard";
import { Spinner } from "./spinner";
import { TotpInput, totpSubmitClass } from "./totp-input";
import { Translated } from "./translated";

type Inputs = {
  code: string;
};

type Props = {
  uri: string;
  secret: string;
  loginName?: string;
  sessionId?: string;
  requestId?: string;
  organization?: string;
  checkAfter?: boolean;
  loginSettings?: LoginSettings;
};
export function TotpRegister({ uri, loginName, sessionId, requestId, organization, checkAfter, loginSettings }: Props) {
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const router = useRouter();
  const runAction = useSettledAction();

  const { register, handleSubmit, formState } = useForm<Inputs>({
    mode: "onChange",
    defaultValues: {
      code: "",
    },
  });

  const t = useTranslations("otp");

  async function continueWithCode(values: Inputs) {
    setLoading(true);
    return runAction(() => verifyTOTP(values.code, loginName, organization))
      .then(async () => {
        // if attribute is set, validate MFA after it is setup, otherwise proceed as usual (when mfa is enforced to login)
        if (checkAfter) {
          const params = new URLSearchParams({});

          if (loginName) {
            params.append("loginName", loginName);
          }
          if (requestId) {
            params.append("requestId", requestId);
          }
          if (organization) {
            params.append("organization", organization);
          }

          return router.push(`/otp/time-based?` + params);
        } else {
          if (requestId && sessionId) {
            const callbackResponse = await runAction(() =>
              completeFlowOrGetUrl(
                {
                  sessionId: sessionId,
                  requestId: requestId,
                  organization: organization,
                },
                loginSettings?.defaultRedirectUri,
              ),
            );

            handleServerActionResponse(callbackResponse, router, setError);
          } else if (loginName) {
            const callbackResponse = await runAction(() =>
              completeFlowOrGetUrl(
                {
                  loginName: loginName,
                  organization: organization,
                },
                loginSettings?.defaultRedirectUri,
              ),
            );

            handleServerActionResponse(callbackResponse, router, setError);
          }
        }
      })
      .catch((e) => {
        setError(e.message);
        return;
      })
      .finally(() => {
        setLoading(false);
      });
  }

  return (
    <div className="flex flex-col items-center">
      {uri && (
        <>
          <a href={uri} className="rounded-2xl bg-white p-4 shadow-sm">
            <QRCodeSVG className="size-44 max-w-full" value={uri} title={t("set.totpDescription")} />
          </a>
          <div className="mt-3 mb-6 flex max-w-full items-center gap-2 rounded-lg border border-[var(--auth-panel-border)] px-3 py-2 text-sm">
            <a href={uri} className="min-w-0 truncate font-medium hover:underline">
              {new URL(uri).searchParams.get("issuer") || t("set.title")}
            </a>
            <CopyToClipboard value={uri} />
          </div>
          <form className="w-full" onSubmit={handleSubmit(continueWithCode)}>
            <TotpInput label={t("set.labels.code")} register={register} />
            {error && (
              <div className="py-4">
                <Alert>{error}</Alert>
              </div>
            )}

            <div className="mt-5 flex w-full">
              <Button
                type="submit"
                className={totpSubmitClass}
                variant={ButtonVariants.Primary}
                disabled={loading || !formState.isValid}
                data-testid="submit-button"
              >
                {loading && <Spinner className="mr-2 h-5 w-5" />}
                <Translated i18nKey="set.submit" namespace="otp" />
              </Button>
            </div>
          </form>
        </>
      )}
    </div>
  );
}
