import json
import os
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split


def export_tree(estimator):
    tree = estimator.tree_

    def serialize(node_id):
        if tree.children_left[node_id] == -1:
            return round(float(tree.value[node_id][0][0]), 2)
        return [
            int(tree.feature[node_id]),
            round(float(tree.threshold[node_id]), 3),
            serialize(int(tree.children_left[node_id])),
            serialize(int(tree.children_right[node_id])),
        ]

    return serialize(0)


def main():
    calories = pd.read_csv("calories.csv")
    exercise = pd.read_csv("exercise.csv")

    data = pd.merge(exercise, calories, on="User_ID")
    data.columns = data.columns.str.lower().str.replace(" ", "_")

    X = data[["gender_x", "age_x", "height_x", "weight_x", "duration_x"]].copy()
    y = data["calories"]
    X.columns = ["gender", "age", "height", "weight", "duration"]
    X["gender"] = X["gender"].map({"male": 0, "female": 1})

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    model = RandomForestRegressor(n_estimators=50, max_depth=8, random_state=42)
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    mae = round(float(mean_absolute_error(y_test, y_pred)), 2)
    r2 = round(float(r2_score(y_test, y_pred)), 4)

    importances = {
        name: round(float(val), 4)
        for name, val in zip(X.columns, model.feature_importances_)
    }

    payload = {
        "features": ["gender", "age", "height", "weight", "duration"],
        "metrics": {"mae": mae, "r2": r2, "n_estimators": 50, "max_depth": 8, "samples": len(data)},
        "feature_importances": importances,
        "trees": [export_tree(est) for est in model.estimators_],
    }

    os.makedirs("public", exist_ok=True)
    out_path = os.path.join("public", "model.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(payload, f, separators=(",", ":"))

    size_kb = os.path.getsize(out_path) / 1024
    print(f"Exported {out_path} ({size_kb:.1f} KB) | MAE={mae} | R2={r2}")
    print("Feature importances:", importances)

    # Save a few deterministic test cases for cross-checking JS inference
    samples = [
        [0, 25, 175, 70, 30],
        [1, 32, 162, 58, 45],
        [0, 50, 180, 92, 60],
        [1, 19, 158, 44, 15],
        [0, 40, 170, 105, 90],
    ]
    df_samples = pd.DataFrame(samples, columns=X.columns)
    preds = [round(float(p), 2) for p in model.predict(df_samples)]
    for s, p in zip(samples, preds):
        print(f"TEST {s} -> {p}")


if __name__ == "__main__":
    main()
