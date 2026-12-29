# Calories Burned Prediction System

A machine learning project that predicts **calories burned** during exercise from gender, age, height, weight, and workout duration, and provides BMI health status, exercise intensity, a recommended weekly plan, and advice.

It includes both:
- **Web App (`public/`)** — Zero-backend static site ready for Vercel, running the exported Random Forest model (`public/model.json`, ~190 KB) directly in the browser for instant predictions.
- **Desktop App (`app.py`)** — The original Python `tkinter` GUI.

## Model Performance

Trained on 15,000 merged records from `calories.csv` and `exercise.csv` using `RandomForestRegressor` (`n_estimators=50`, `max_depth=8`, 80/20 train-test split):

| Metric | Value |
| --- | --- |
| **R² Score** | `0.9638` |
| **MAE** | `8.46 kcal` |
| **Web Model Size** | `~190 KB` (`public/model.json`) |

## Project Structure

```text
├── public/
│   ├── index.html      # Web app UI
│   ├── styles.css      # Responsive styling
│   ├── app.js          # In-browser Random Forest inference & UI logic
│   └── model.json      # Exported compact Random Forest model
├── app.py              # Original Tkinter desktop app
├── train_model.py      # Trains & saves local model.pkl
├── export_model.py     # Trains & exports compact public/model.json
├── calories.csv        # Calories dataset
├── exercise.csv        # Exercise dataset
├── feature.png         # Feature importance plot
├── graph.png           # Actual vs Predicted plot
└── vercel.json         # Vercel static deployment config
```

## Run Locally

### Web App
Open `public/index.html` via any local static server, for example:
```bash
npx serve public
```

### Re-export the Web Model
```bash
pip install pandas scikit-learn
python export_model.py
```

### Desktop App (Tkinter)
```bash
python train_model.py
python app.py
```

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com/new) — `vercel.json` is already configured with `"outputDirectory": "public"`.
3. Click **Deploy**. No build command or environment variables are needed.
