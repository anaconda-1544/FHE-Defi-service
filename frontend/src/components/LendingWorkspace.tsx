import { useRef, useState } from "react";

import type { Position } from "../hooks/usePosition";
import { getLendingStep } from "../lib/lendingStep";
import { formatAmount } from "../lib/units";
import { ActionsCard, type ActionsCardHandle } from "./ActionsCard";
import type { Activity } from "./ActivityCard";
import { Icon } from "./Icon";
import { PositionCard } from "./PositionCard";

export function LendingWorkspace({ position, onActivity }: {
  position: Position;
  onActivity: (activity: Activity) => void;
}) {
  const [actionsOpen, setActionsOpen] = useState(false);
  const [fundingOpen, setFundingOpen] = useState(false);
  const actions = useRef<ActionsCardHandle>(null);
  const actionPanel = useRef<HTMLDivElement>(null);
  const positionDetails = useRef<HTMLDetailsElement>(null);
  const { values, grantPermit, permitAddresses } = position;
  const step = getLendingStep({
    hasPermit: position.hasPermit,
    isLoading: position.isLoading,
    readFailed: Boolean(position.readError),
    decryptFailed: Boolean(position.decryptError),
    ...values,
  });
  const primaryLabel = step.kind === "unlock" && grantPermit.isPending
    ? "지갑에서 서명해 주세요…"
    : step.cta;
  const showValue = (value: bigint | undefined) =>
    !position.hasPermit ? "잠김" : value === undefined ? "—" : formatAmount(value);

  function showActions() {
    setActionsOpen(true);
    requestAnimationFrame(() => {
      actionPanel.current?.focus();
    });
  }

  function showPositionDetails() {
    if (!positionDetails.current) return;
    positionDetails.current.open = true;
    positionDetails.current.querySelector("summary")?.focus();
  }

  function runPrimary() {
    switch (step.kind) {
      case "loading": return;
      case "unlock":
        grantPermit.mutate(permitAddresses);
        return;
      case "retry":
        position.retryReads();
        return;
      case "fund":
        setFundingOpen((open) => !open);
        return;
      default:
        actions.current?.select(step.kind);
        showActions();
    }
  }

  return (
    <div className="lending-workspace">
      <div className="lend-overview">
        <section className="lend-hero" aria-labelledby="lend-title">
          <div className="lend-hero-top">
            <span className="lend-kicker"><Icon name="shield" size={15} /> 프라이빗 담보 대출</span>
            <span className="pill">Sepolia 테스트넷</span>
          </div>
          <div className="lend-guide" aria-live="polite">
            <span className="lend-step-caption">다음 단계</span>
            <h2 id="lend-title">{step.title}</h2>
            <p>{step.description}</p>
          </div>
          <div className="lend-controls">
            {primaryLabel && (
              <button type="button" className="btn primary" onClick={runPrimary}
                disabled={step.kind === "unlock" && (grantPermit.isPending || !permitAddresses.length)}
                aria-expanded={step.kind === "fund" ? fundingOpen : undefined}
                aria-controls={step.kind === "fund" ? "funding-guide" : undefined}>
                {primaryLabel}
              </button>
            )}
            <button type="button" className="btn ghost" aria-expanded={actionsOpen} aria-controls="lend-actions"
              onClick={() => actionsOpen ? setActionsOpen(false) : showActions()}>
              {actionsOpen ? "거래 접기" : "다른 거래 보기"}
            </button>
          </div>
          {step.kind === "fund" && fundingOpen && (
            <div className="lend-funding" id="funding-guide">
              <strong>테스트 토큰 두 종류는 용도가 달라요.</strong>
              <p>mETH는 담보용이에요. 팀 운영자에게 테스트 지갑 주소를 알려주고 mETH를 요청하세요. 거래 수수료에는 별도의 Sepolia ETH가 필요해요.</p>
            </div>
          )}
          {step.kind === "unlock" && grantPermit.error && (
            <p className="error" role="alert">서명이 완료되지 않았어요. 지갑 팝업을 확인한 뒤 다시 시도하세요.</p>
          )}
        </section>
        <section className="card lend-stats" aria-labelledby="lend-stats-title">
          <div className="card-head"><h2 id="lend-stats-title">내 대출 현황</h2><Icon name="lock" size={16} /></div>
          <dl>
            <div><dt>맡긴 담보</dt><dd>{showValue(values.collateral)} <span>mETH</span></dd></div>
            <div><dt>남은 빚 <small>이자 포함</small></dt><dd>{showValue(values.debt)} <span>mUSDC</span></dd></div>
            <div><dt>더 빌릴 수 있는 금액</dt><dd>{showValue(values.available)} <span>mUSDC</span></dd></div>
          </dl>
          {values.health === "danger" && !position.readError && !position.decryptError && (
            <p className="warn small" role="status">청산 기준을 넘었어요. 다음 점검 전에 빚을 줄이는 게 우선이에요.</p>
          )}
        </section>
      </div>
      <div id="lend-actions" className="lend-action-panel" ref={actionPanel} tabIndex={-1} hidden={!actionsOpen}>
        <ActionsCard ref={actions} position={position} onActivity={onActivity} onShowPosition={showPositionDetails} />
      </div>
      <details className="lend-disclosure" id="position-details" ref={positionDetails}>
        <summary>잔고·대출 결과·온체인 정보</summary>
        <PositionCard position={position} />
      </details>
    </div>
  );
}
