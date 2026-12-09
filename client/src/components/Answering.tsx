import { useEffect, useState } from "react";
import type { AnsweringView } from "../protocol";
import { MAX_ANSWER_LENGTH } from "../protocol";
import { Timer } from "./Timer";

interface Props {
  view: AnsweringView;
  onSubmit: (text: string, pass: boolean) => void;
  onSkip: () => void;
  busy: boolean;
}

export function Answering({ view, onSubmit, onSkip, busy }: Props) {
  const [text, setText] = useState("");

  // A fresh or skipped question clears the draft.
  useEffect(() => {
    setText("");
  }, [view.question]);

  const trimmed = text.trim();

  return (
    <div className="screen">
      <div className="phasebar">
        <span className="label">
          Round {view.roundNumber} of {view.totalRounds}
        </span>
        <Timer deadline={view.deadline} total={view.config.answerSeconds} />
      </div>

      <div className="card card--question">
        <span className="label label--quiet">Answer in secret</span>
        <p className="question">{view.question}</p>
      </div>

      {view.youSubmitted ? (
        <div className="card card--locked">
          <span className="tick">&#10003;</span>
          <div>
            <strong>{view.youPassed ? "You passed this round." : "Answer locked in."}</strong>
            {view.yourAnswer ? <p className="echo">&ldquo;{view.yourAnswer}&rdquo;</p> : null}
            <p className="fineprint">Nobody sees it until the guessing round.</p>
          </div>
        </div>
      ) : (
        <div className="card">
          <textarea
            className="textarea"
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, MAX_ANSWER_LENGTH))}
            placeholder="Say what you actually think..."
            rows={4}
            maxLength={MAX_ANSWER_LENGTH}
          />
          <div className="counter">
            {trimmed.length}/{MAX_ANSWER_LENGTH}
          </div>
          <button
            className="btn btn--primary btn--block"
            disabled={trimmed.length === 0 || busy}
            onClick={() => onSubmit(trimmed, false)}
          >
            Submit answer
          </button>
          <button
            className="btn btn--quiet btn--block"
            disabled={busy}
            onClick={() => onSubmit("", true)}
          >
            Pass this round
          </button>
          <p className="fineprint">Passing needs no explanation. Your answer stays out of the pool.</p>
        </div>
      )}

      <div className="progress">
        <strong>
          {view.submittedCount} of {view.expectedCount}
        </strong>{" "}
        answered
        <div className="pips">
          {Array.from({ length: view.expectedCount }).map((_, i) => (
            <span key={i} className={`pip ${i < view.submittedCount ? "pip--on" : ""}`} />
          ))}
        </div>
      </div>

      {view.canSkipQuestion ? (
        <button className="btn btn--quiet btn--block" disabled={busy} onClick={onSkip}>
          Skip this question (host)
        </button>
      ) : null}
    </div>
  );
}
