const CONTACT = 'traders@paisleymarkets.example';

export const metadata = { title: 'Privacy notice' };

export default function PrivacyPage() {
  return (
    <div className="wrap" style={{ maxWidth: 760 }}>
      <div className="page-head">
        <h1>Privacy notice</h1>
        <p className="muted">How we use the personal data of traders who apply for a stall.</p>
      </div>

      <div className="card">
        <h3>What we collect</h3>
        <p>
          Your name, email address and password (stored securely by our authentication provider), and the details you
          give in your stall application: business name, contact email, optional phone number and website, stall
          preferences and the time you confirmed you had read this notice.
        </p>

        <h3>Why we collect it</h3>
        <p>
          Only to assess your application, contact you about it and, if approved, show your business name and
          description on the stalls page. The lawful basis is that processing is necessary to take steps you ask for
          before entering into a contract for a stall (UK GDPR Article 6(1)(b)). Card payments are handled by Stripe;
          we never receive your card number.
        </p>

        <h3>Who can see it</h3>
        <p>
          You can see your own data. Event organisers can see applications to review them. Visitors only see the
          name, category and description of approved stalls. We do not sell or share your data.
        </p>

        <h3>Your rights</h3>
        <ul>
          <li>
            <b>Access:</b> download a copy of your data from your dashboard at any time.
          </li>
          <li>
            <b>Erasure:</b> delete your account from your dashboard; your applications and any stall are removed with
            it.
          </li>
          <li>
            <b>Withdraw:</b> withdraw a pending application at any time.
          </li>
        </ul>

        <h3>Visitor statistics</h3>
        <p>
          We may count page views with Umami, a privacy-focused analytics tool that does not use cookies or store IP
          addresses.
        </p>

        <h3>Contact</h3>
        <p>
          <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
        </p>
        <p className="small muted">This is a proof-of-concept site created for a university assignment.</p>
      </div>
    </div>
  );
}
