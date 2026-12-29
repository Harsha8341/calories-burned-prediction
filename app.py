import tkinter as tk
from tkinter import messagebox
import pickle

# Load model
model = pickle.load(open("model.pkl", "rb"))

def predict():
    try:
        gender = 0 if gender_var.get() == "Male" else 1

        age_val = int(age.get())
        height_val = float(height.get())
        weight_val = float(weight.get())
        minutes = int(time.get())

        # Validation
        if not (10 <= age_val <= 100):
            raise ValueError("Age must be 10–100")
        if not (100 <= height_val <= 220):
            raise ValueError("Height must be 100–220 cm")
        if not (30 <= weight_val <= 200):
            raise ValueError("Weight must be 30–200 kg")
        if not (1 <= minutes <= 300):
            raise ValueError("Exercise time must be 1–300 minutes")

        values = [[gender, age_val, height_val, weight_val, minutes]]

        calories = model.predict(values)[0]

        # Limit unrealistic values
        calories = max(50, min(calories, 1000))

        # BMI calculation
        height_m = height_val / 100
        bmi = weight_val / (height_m ** 2)

        # Status (user-friendly)
        if bmi < 18.5:
            status = "Underweight"
            advice = "You should eat more and avoid heavy workouts."
        elif bmi < 25:
            status = "Normal"
            advice = "You are healthy. Maintain your routine."
        elif bmi < 30:
            status = "Overweight"
            advice = "You should increase your exercise."
        else:
            status = "High Weight"
            advice = "You should exercise regularly and follow a healthy diet."

        # Intensity
        cal_per_min = calories / minutes
        if cal_per_min < 3:
            intensity = "Low"
        elif cal_per_min < 8:
            intensity = "Moderate"
        else:
            intensity = "High"

        # Weekly plan
        if status == "Normal":
            plan = "Exercise 4–5 days per week"
        elif status == "Overweight":
            plan = "Exercise 5–6 days per week"
        else:
            plan = "Daily exercise is recommended"

        # Output (clean & professional)
        output.config(
            text=f"Calories Burned: {round(calories,2)} kcal\n\n"
                 f"Exercise Duration: {minutes} minutes\n\n"
                 f"Health Status:\n"
                 f"  BMI: {round(bmi,1)} ({status})\n\n"
                 f"Exercise Intensity:\n"
                 f"  {intensity} intensity workout\n\n"
                 f"Recommended Weekly Plan:\n"
                 f"  {plan}\n\n"
                 f"Advice:\n"
                 f"  {advice}"
        )

    except Exception as e:
        messagebox.showerror("Error", str(e))


# GUI
root = tk.Tk()
root.title("Calories Burned Prediction System")
root.geometry("400x520")

tk.Label(root, text="Calories Burned Prediction System",
         font=("Arial", 14, "bold")).pack(pady=10)

gender_var = tk.StringVar(value="Male")
tk.OptionMenu(root, gender_var, "Male", "Female").pack()

def box(label):
    tk.Label(root, text=label).pack()
    e = tk.Entry(root)
    e.pack()
    return e

age = box("Age (years)")
height = box("Height (cm)")
weight = box("Weight (kg)")
time = box("Exercise Time (minutes)")

tk.Button(root, text="Predict", command=predict).pack(pady=10)

output = tk.Label(root, text="", wraplength=350,
                  font=("Arial", 11, "bold"),
                  justify="left")
output.pack()

root.mainloop()