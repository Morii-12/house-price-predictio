import PredictionForm from "../components/PredictionForm";

export default function HomePage() {
  return (
    <section>
      <div className="hero">
        <p className="eyebrow">Trained on 98,000+ listings across India</p>
        <h1>What's this property actually worth?</h1>
        <p className="lede">
          Enter the details below and the model — a random forest trained on cleaned, real listing
          data — will estimate a fair market price.
        </p>
      </div>
      <PredictionForm />
    </section>
  );
}
