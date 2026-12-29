import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score
import pickle

# Load data
calories = pd.read_csv("calories.csv")
exercise = pd.read_csv("exercise.csv")

# Merge datasets
data = pd.merge(exercise, calories, on="User_ID")

# Clean column names
data.columns = data.columns.str.lower().str.replace(" ", "_")

# Select features (no heart rate / temp)
X = data[['gender_x', 'age_x', 'height_x', 'weight_x', 'duration_x']]
y = data['calories']

# Rename columns
X.columns = ['gender', 'age', 'height', 'weight', 'duration']

# Convert gender
X['gender'] = X['gender'].map({'male': 0, 'female': 1})

# Split data
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# Train model
model = RandomForestRegressor(n_estimators=100, random_state=42)
model.fit(X_train, y_train)

# Evaluate
y_pred = model.predict(X_test)

print("\nModel Performance:")
print("MAE:", round(mean_absolute_error(y_test, y_pred), 2))
print("R2 Score:", round(r2_score(y_test, y_pred), 2))

# Save model
pickle.dump(model, open("model.pkl", "wb"))

print("\nModel saved successfully!")