import { getTranslations } from "next-intl/server";
import { GoogleSignInButton } from "@/components/google-sign-in-button";

export default async function HomePage() {
  const t = await getTranslations("HomePage");

  return (
    <main className="rumbo-page">
      <div className="rumbo-container">
        <header className="brand">
          <span className="brand-mark" aria-hidden="true">
            R
          </span>
          <span>Rumbo</span>
        </header>
        <section className="hero" aria-labelledby="home-title">
          <p className="eyebrow">{t("eyebrow")}</p>
          <h1 id="home-title">{t("title")}</h1>
          <p className="intro">{t("description")}</p>
          <GoogleSignInButton />
          <ol className="learning-path" aria-label={t("stepsLabel")}>
            <li>
              <span className="step-number">01</span>
              <h2>{t("learnTitle")}</h2>
              <p>{t("learnDescription")}</p>
            </li>
            <li>
              <span className="step-number">02</span>
              <h2>{t("practiceTitle")}</h2>
              <p>{t("practiceDescription")}</p>
            </li>
            <li>
              <span className="step-number">03</span>
              <h2>{t("evaluateTitle")}</h2>
              <p>{t("evaluateDescription")}</p>
            </li>
          </ol>
        </section>
      </div>
    </main>
  );
}
