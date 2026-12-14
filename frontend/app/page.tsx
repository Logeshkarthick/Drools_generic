"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

type DataType = "STRING" | "NUMBER" | "BOOLEAN" | "DATE";

type Operator =
  | "EQ"
  | "NE"
  | "GT"
  | "GTE"
  | "LT"
  | "LTE"
  | "CONTAINS"
  | "STARTS_WITH"
  | "ENDS_WITH"
  | "IN"
  | "EXISTS";

type MatchType = "ALL" | "ANY";

type ExecutionMode = "ALL_MATCH" | "FIRST_MATCH";

type Condition = {
  field: string;
  dataType: DataType;
  operator: Operator;
  value: string;
};

type Action = {
  targetField: string;
  dataType: DataType;
  value: string;
};

type Rule = {
  id: string;
  applicationKey: string;
  ruleKey: string;
  name: string;
  description: string;
  version: number;
  active: boolean;
  priority: number;
  matchType: MatchType;
  executionMode: ExecutionMode;
  conditions: Condition[];
  actions: Action[];
  generatedDrl: string;
};

type EvaluationResponse = {
  applicationKey: string;
  outputs: Record<string, unknown>;
  matchedRules: string[];
  firedRules: number;
  executionId?: string;
};

type ErrorResponse = {
  error?: string;
  message?: string;
};

function createEmptyCondition(): Condition {
  return {
    field: "",
    dataType: "STRING",
    operator: "EQ",
    value: "",
  };
}

function createEmptyAction(): Action {
  return {
    targetField: "",
    dataType: "STRING",
    value: "",
  };
}

async function callApi<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API}${path}`, options);

  const responseText = await response.text();

  let responseData: unknown = {};

  if (responseText) {
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = {
        error: responseText,
      };
    }
  }

  if (!response.ok) {
    console.error("Backend error response:", responseData);

    if (typeof responseData === "object" && responseData !== null) {
      const errorResponse = responseData as ErrorResponse;

      throw new Error(
        errorResponse.error ??
          errorResponse.message ??
          `Request failed with status ${response.status}`,
      );
    }

    throw new Error(`Request failed with status ${response.status}`);
  }

  return responseData as T;
}

export default function Home() {
  const [applicationKey, setApplicationKey] = useState("");

  const [ruleKey, setRuleKey] = useState("");

  const [ruleName, setRuleName] = useState("");

  const [description, setDescription] = useState("");

  const [priority, setPriority] = useState(0);

  const [matchType, setMatchType] = useState<MatchType>("ALL");

  const [executionMode, setExecutionMode] =
    useState<ExecutionMode>("ALL_MATCH");

  const [conditions, setConditions] = useState<Condition[]>([
    createEmptyCondition(),
  ]);

  const [actions, setActions] = useState<Action[]>([createEmptyAction()]);

  const [facts, setFacts] = useState("{}");

  const [rules, setRules] = useState<Rule[]>([]);

  const [message, setMessage] = useState("");

  const [result, setResult] = useState("");

  const [loading, setLoading] = useState(false);

  const loadRules = useCallback(async () => {
    const cleanApplicationKey = applicationKey.trim();

    if (!cleanApplicationKey) {
      setRules([]);
      return;
    }

    try {
      const ruleList = await callApi<Rule[]>(
        `/api/rules?applicationKey=${encodeURIComponent(cleanApplicationKey)}`,
      );

      setRules(Array.isArray(ruleList) ? ruleList : []);
    } catch (error) {
      setRules([]);

      setMessage(
        error instanceof Error ? error.message : "Unable to load rules",
      );
    }
  }, [applicationKey]);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  /*
   * IMPORTANT FIX:
   * newValue updates the actual selected property.
   *
   * Example:
   * key = "field" updates condition.field
   * key = "operator" updates condition.operator
   * key = "value" updates condition.value
   */
  const updateCondition = (
    index: number,
    key: keyof Condition,
    newValue: string,
  ) => {
    setConditions((currentConditions) =>
      currentConditions.map((condition, conditionIndex) => {
        if (conditionIndex !== index) {
          return condition;
        }

        const updatedCondition = {
          ...condition,
          [key]: newValue,
        } as Condition;

        if (key === "operator" && newValue === "EXISTS") {
          updatedCondition.value = "";
        }

        return updatedCondition;
      }),
    );
  };

  /*
   * IMPORTANT FIX:
   * newValue updates targetField,
   * dataType, or value.
   */
  const updateAction = (index: number, key: keyof Action, newValue: string) => {
    setActions((currentActions) =>
      currentActions.map((action, actionIndex) => {
        if (actionIndex !== index) {
          return action;
        }

        return {
          ...action,
          [key]: newValue,
        } as Action;
      }),
    );
  };

  const addCondition = () => {
    setConditions((currentConditions) => [
      ...currentConditions,
      createEmptyCondition(),
    ]);
  };

  const removeCondition = (index: number) => {
    setConditions((currentConditions) =>
      currentConditions.filter((_, conditionIndex) => conditionIndex !== index),
    );
  };

  const addAction = () => {
    setActions((currentActions) => [...currentActions, createEmptyAction()]);
  };

  const removeAction = (index: number) => {
    setActions((currentActions) =>
      currentActions.filter((_, actionIndex) => actionIndex !== index),
    );
  };

  const createNewRule = () => {
    setRuleKey("");
    setRuleName("");
    setDescription("");
    setPriority(0);
    setMatchType("ALL");
    setExecutionMode("ALL_MATCH");

    setConditions([createEmptyCondition()]);

    setActions([createEmptyAction()]);

    setFacts("{}");
    setMessage("");
    setResult("");
  };

  const validateRule = (): string | null => {
    const cleanApplicationKey = applicationKey.trim();

    const cleanRuleKey = ruleKey.trim();

    const keyPattern = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$/;

    if (!keyPattern.test(cleanApplicationKey)) {
      return "Application key must contain only letters, numbers, hyphens, and underscores.";
    }

    if (!keyPattern.test(cleanRuleKey)) {
      return "Rule key must contain only letters, numbers, hyphens, and underscores.";
    }

    if (!ruleName.trim()) {
      return "Rule name is required.";
    }

    if (conditions.length === 0) {
      return "At least one condition is required.";
    }

    for (const condition of conditions) {
      if (!condition.field.trim()) {
        return "Enter a field name for every condition.";
      }

      if (condition.operator !== "EXISTS" && !condition.value.trim()) {
        return `Enter a value for condition "${condition.field}".`;
      }
    }

    if (actions.length === 0) {
      return "At least one action is required.";
    }

    for (const action of actions) {
      if (!action.targetField.trim()) {
        return "Enter an output field for every action.";
      }

      if (!action.value.trim()) {
        return `Enter a value for action "${action.targetField}".`;
      }
    }

    return null;
  };

  async function saveRule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationError = validateRule();

    if (validationError) {
      setMessage(validationError);
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const cleanApplicationKey = applicationKey.trim();

      const cleanRuleKey = ruleKey.trim();

      const requestBody = {
        applicationKey: cleanApplicationKey,

        ruleKey: cleanRuleKey,

        name: ruleName.trim(),

        description: description.trim(),

        priority,
        matchType,
        executionMode,

        conditions: conditions.map((condition) => ({
          field: condition.field.trim(),

          dataType: condition.dataType,

          operator: condition.operator,

          value:
            condition.operator === "EXISTS" ? null : condition.value.trim(),
        })),

        actions: actions.map((action) => ({
          targetField: action.targetField.trim(),

          dataType: action.dataType,

          value: action.value.trim(),
        })),
      };

      console.log("Rule request:", JSON.stringify(requestBody, null, 2));

      const savedRule = await callApi<Rule>("/api/rules", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      setApplicationKey(cleanApplicationKey);

      setRuleKey(cleanRuleKey);

      setMessage(`Saved ${savedRule.ruleKey} version ${savedRule.version}`);

      await loadRules();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Unable to save rule",
      );
    } finally {
      setLoading(false);
    }
  }

  async function evaluateRules() {
    setLoading(true);
    setResult("");

    try {
      const cleanApplicationKey = applicationKey.trim();

      if (!cleanApplicationKey) {
        throw new Error("Application key is required.");
      }

      let parsedFacts: unknown;

      try {
        parsedFacts = JSON.parse(facts);
      } catch {
        throw new Error("Invalid JSON. Enter a valid JSON object.");
      }

      if (
        typeof parsedFacts !== "object" ||
        parsedFacts === null ||
        Array.isArray(parsedFacts)
      ) {
        throw new Error("Evaluation input must be a JSON object.");
      }

      const evaluationResult = await callApi<EvaluationResponse>(
        `/api/evaluations/${encodeURIComponent(cleanApplicationKey)}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            facts: parsedFacts,
          }),
        },
      );

      setResult(JSON.stringify(evaluationResult, null, 2));
    } catch (error) {
      setResult(error instanceof Error ? error.message : "Evaluation failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <header>
        <span>DECISION FABRIC</span>

        <h1>Generic Drools Rule Platform</h1>

        <p>
          Configure and execute reusable business rules for multiple
          applications.
        </p>
      </header>

      <form onSubmit={saveRule}>
        <section>
          <div className="title-row">
            <h2>1. Rule identity</h2>

            <button
              type="button"
              className="secondary"
              onClick={createNewRule}
              disabled={loading}
            >
              New rule
            </button>
          </div>

          <div className="grid">
            <label>
              Application key
              <input
                placeholder="example: support-app"
                value={applicationKey}
                title="Use letters, numbers, hyphens, or underscores."
                onChange={(event) =>
                  setApplicationKey(
                    event.target.value.replace(/[^a-zA-Z0-9_-]/g, ""),
                  )
                }
                required
              />
            </label>

            <label>
              Rule key
              <input
                placeholder="example: critical-ticket"
                value={ruleKey}
                title="Use letters, numbers, hyphens, or underscores."
                onChange={(event) =>
                  setRuleKey(event.target.value.replace(/[^a-zA-Z0-9_-]/g, ""))
                }
                required
              />
            </label>

            <label>
              Rule name
              <input
                placeholder="Enter rule name"
                value={ruleName}
                onChange={(event) => setRuleName(event.target.value)}
                required
              />
            </label>

            <label>
              Description
              <input
                placeholder="Enter description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
              />
            </label>

            <label>
              Priority
              <input
                type="number"
                value={priority}
                onChange={(event) => setPriority(Number(event.target.value))}
              />
            </label>

            <label>
              Condition matching
              <select
                value={matchType}
                onChange={(event) =>
                  setMatchType(event.target.value as MatchType)
                }
              >
                <option value="ALL">Match all conditions</option>

                <option value="ANY">Match any condition</option>
              </select>
            </label>

            <label>
              Execution mode
              <select
                value={executionMode}
                onChange={(event) =>
                  setExecutionMode(event.target.value as ExecutionMode)
                }
              >
                <option value="ALL_MATCH">Run all matching rules</option>

                <option value="FIRST_MATCH">Run highest priority rule</option>
              </select>
            </label>
          </div>
        </section>

        <section>
          <div className="title-row">
            <h2>2. Conditions</h2>

            <button
              type="button"
              className="secondary"
              onClick={addCondition}
              disabled={loading}
            >
              Add condition
            </button>
          </div>

          {conditions.map((condition, index) => (
            <div className="rule-row" key={`condition-${index}`}>
              <input
                placeholder="Enter field name"
                value={condition.field}
                onChange={(event) =>
                  updateCondition(index, "field", event.target.value)
                }
                required
              />

              <select
                value={condition.dataType}
                onChange={(event) =>
                  updateCondition(index, "dataType", event.target.value)
                }
              >
                <option value="STRING">STRING</option>

                <option value="NUMBER">NUMBER</option>

                <option value="BOOLEAN">BOOLEAN</option>

                <option value="DATE">DATE</option>
              </select>

              <select
                value={condition.operator}
                onChange={(event) =>
                  updateCondition(index, "operator", event.target.value)
                }
              >
                <option value="EQ">Equal</option>

                <option value="NE">Not equal</option>

                <option value="GT">Greater than</option>

                <option value="GTE">Greater than or equal</option>

                <option value="LT">Less than</option>

                <option value="LTE">Less than or equal</option>

                <option value="CONTAINS">Contains</option>

                <option value="STARTS_WITH">Starts with</option>

                <option value="ENDS_WITH">Ends with</option>

                <option value="IN">In list</option>

                <option value="EXISTS">Exists</option>
              </select>

              <input
                placeholder={
                  condition.operator === "EXISTS"
                    ? "Value not required"
                    : "Enter comparison value"
                }
                value={condition.value}
                disabled={condition.operator === "EXISTS"}
                onChange={(event) =>
                  updateCondition(index, "value", event.target.value)
                }
                required={condition.operator !== "EXISTS"}
              />

              <button
                type="button"
                className="danger"
                disabled={loading || conditions.length === 1}
                onClick={() => removeCondition(index)}
              >
                Remove
              </button>
            </div>
          ))}
        </section>

        <section>
          <div className="title-row">
            <h2>3. Actions</h2>

            <button
              type="button"
              className="secondary"
              onClick={addAction}
              disabled={loading}
            >
              Add action
            </button>
          </div>

          {actions.map((action, index) => (
            <div className="action-row" key={`action-${index}`}>
              <input
                placeholder="Enter output field"
                value={action.targetField}
                onChange={(event) =>
                  updateAction(index, "targetField", event.target.value)
                }
                required
              />

              <select
                value={action.dataType}
                onChange={(event) =>
                  updateAction(index, "dataType", event.target.value)
                }
              >
                <option value="STRING">STRING</option>

                <option value="NUMBER">NUMBER</option>

                <option value="BOOLEAN">BOOLEAN</option>

                <option value="DATE">DATE</option>
              </select>

              <input
                placeholder="Enter output value"
                value={action.value}
                onChange={(event) =>
                  updateAction(index, "value", event.target.value)
                }
                required
              />

              <button
                type="button"
                className="danger"
                disabled={loading || actions.length === 1}
                onClick={() => removeAction(index)}
              >
                Remove
              </button>
            </div>
          ))}

          <button type="submit" disabled={loading}>
            {loading ? "Processing..." : "Generate, compile and save rule"}
          </button>

          {message && <p className="message">{message}</p>}
        </section>
      </form>

      <section>
        <h2>4. Evaluate JSON data</h2>

        <p>Enter JSON containing the fields required by the active rules.</p>

        <textarea
          rows={10}
          value={facts}
          placeholder={`{
  "fieldName": "fieldValue"
}`}
          onChange={(event) => setFacts(event.target.value)}
        />

        <div>
          <button type="button" onClick={evaluateRules} disabled={loading}>
            {loading ? "Processing..." : "Evaluate active rules"}
          </button>
        </div>

        <pre>{result || "Evaluation result will appear here."}</pre>
      </section>

      <section>
        <div className="title-row">
          <h2>
            Rule versions
            {applicationKey ? ` for ${applicationKey}` : ""}
          </h2>

          <button
            type="button"
            className="secondary"
            onClick={() => void loadRules()}
            disabled={loading}
          >
            Refresh
          </button>
        </div>

        <div className="cards">
          {rules.length === 0 ? (
            <p>No rules found for this application.</p>
          ) : (
            rules.map((rule) => (
              <article key={rule.id}>
                <b>{rule.name}</b>

                <span className={rule.active ? "active" : "inactive"}>
                  {rule.active ? "Active" : "Inactive"}
                </span>

                <p>Rule key: {rule.ruleKey}</p>

                <p>Version: {rule.version}</p>

                <p>Priority: {rule.priority}</p>

                <details>
                  <summary>Generated DRL</summary>

                  <pre>{rule.generatedDrl}</pre>
                </details>
              </article>
            ))
          )}
        </div>
      </section>
    </main>
  );
}
