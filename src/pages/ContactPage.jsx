import { ContentCard } from "../components/common/Cards.jsx";
import ContactForm from "../components/forms/ContactForm.jsx";
import Page from "../components/layout/Page.jsx";
import SubHero from "../components/sections/SubHero.jsx";

export default function ContactPage() {
  return (
    <Page>
      <SubHero
        copy="Whether you have a question, prayer request, or you're planning your first visit, we'd be glad to hear from you."
        image="./assets/images/derived/contact-hero.jpg"
        label="Contact"
        pageKey="contact"
        title="Reach out to the LPC family."
      />
      <section className="section section--tight">
        <div className="container grid-two">
          <div className="content-stack">
            <ContentCard title="Phone">020 8690 0701</ContentCard>
            <ContentCard title="Email">info@lpc.org.uk</ContentCard>
            <ContentCard title="Main Address">Oasis Centre, Essex Rd, Romford RM6 4JA</ContentCard>
          </div>
          <article className="contact-card">
            <h3>Send a message</h3>
            <ContactForm />
          </article>
        </div>
      </section>
    </Page>
  );
}
