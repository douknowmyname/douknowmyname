"""Claude Sonnet 4.5 narrative advisor via emergentintegrations."""
import os
import uuid

from emergentintegrations.llm.chat import LlmChat, UserMessage

SYSTEM_MESSAGE = (
    "You are an expert Indian financial advisor in a Wealth Management app. "
    "Given a user's profile, risk category, and their recommended portfolio "
    "allocation across Gold, Stocks, Mutual Funds, and Insurance, write a "
    "short, friendly and data-driven narrative (max 160 words). Explain WHY "
    "this mix suits the user, call out trade-offs, and end with 2 concrete, "
    "actionable next steps. Use plain English. Do NOT include disclaimers, "
    "markdown headings, or numbered headings — just flowing paragraphs."
)


async def generate_advice(profile: dict, allocation: dict, category: str,
                          score: int) -> str:
    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        return _fallback_advice(category, allocation)

    prompt = (
        f"User profile: age={profile.get('age')}, dependents={profile.get('dependents')}, "
        f"monthly income=₹{profile.get('income')}, monthly expenses=₹{profile.get('monthly_expenses')}, "
        f"monthly savings=₹{profile.get('monthly_savings')}, "
        f"risk tolerance={profile.get('risk_tolerance')}, "
        f"investment horizon={profile.get('horizon_years')} years, "
        f"experience={profile.get('experience')}, primary goal={profile.get('primary_goal')}.\n\n"
        f"Computed risk score: {score}/100 → category: {category}.\n"
        f"Recommended allocation (%): Gold {allocation.get('gold')}, "
        f"Stocks {allocation.get('stocks')}, Mutual Funds {allocation.get('mutual_funds')}, "
        f"Insurance {allocation.get('insurance')}.\n\n"
        "Write the narrative now."
    )

    try:
        chat = LlmChat(
            api_key=api_key,
            session_id=f"advice-{uuid.uuid4()}",
            system_message=SYSTEM_MESSAGE,
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")
        reply = await chat.send_message(UserMessage(text=prompt))
        return (reply or "").strip() or _fallback_advice(category, allocation)
    except Exception as e:
        print(f"[llm] advice generation failed: {e}")
        return _fallback_advice(category, allocation)


def _fallback_advice(category: str, allocation: dict) -> str:
    return (
        f"Based on your {category.lower()} risk profile, we've built a portfolio "
        f"with {allocation.get('stocks')}% in stocks, {allocation.get('mutual_funds')}% "
        f"in mutual funds, {allocation.get('gold')}% in gold, and "
        f"{allocation.get('insurance')}% in insurance. This mix balances growth with "
        "stability and aligns with your time horizon. Next steps: (1) start a monthly "
        "SIP in a diversified index mutual fund, and (2) ensure your insurance covers "
        "at least 10x your annual income before increasing equity exposure."
    )
