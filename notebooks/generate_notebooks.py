import os
import json

notebook_defs = [
    ('01_dataset_understanding.ipynb', 'Dataset Understanding & Exploration', [
        ('markdown', '# 01. Dataset Understanding\n\nThis notebook demonstrates streaming and inspecting the **PaySim** Financial Fraud dataset from Hugging Face (`theman10/paysim`).'),
        ('code', '''from ml.data_loader import load_from_huggingface
df = load_from_huggingface(num_samples=1000)
print('Dataset Shape:', df.shape)
print('Columns:', df.columns.tolist())
df.head()''')
    ]),
    ('02_eda.ipynb', 'Exploratory Data Analysis', [
        ('markdown', '# 02. Exploratory Data Analysis (EDA)\n\nAnalysis of class distribution, transaction types, amounts, and outlier distributions.'),
        ('code', '''from ml.eda import run_eda
run_eda()
print('EDA charts generated in reports/figures/')''')
    ]),
    ('03_preprocessing.ipynb', 'Data Preprocessing & Splitting', [
        ('markdown', '# 03. Data Preprocessing\n\nStratified train, validation, and test splitting with RobustScaler fitting strictly on training data.'),
        ('code', '''from ml.preprocessing import run_preprocessing
res = run_preprocessing()
print('Preprocessing results:', res)''')
    ]),
    ('04_feature_engineering.ipynb', 'Domain Feature Engineering', [
        ('markdown', '# 04. Feature Engineering\n\nEngineering balance discrepancies, account draining indicators, and transaction type encodings.'),
        ('code', '''import pandas as pd
from ml.feature_engineering import extract_features
sample = pd.DataFrame([{
    "step": 1, "type": "TRANSFER", "amount": 50000.0,
    "nameOrig": "C12345", "oldbalanceOrg": 50000.0, "newbalanceOrig": 0.0,
    "nameDest": "C98765", "oldbalanceDest": 0.0, "newbalanceDest": 0.0
}])
features = extract_features(sample)
features.T''')
    ]),
    ('05_model_training.ipynb', 'Model Development & Hyperparameter Tuning', [
        ('markdown', '# 05. Model Training\n\nTraining Logistic Regression, Decision Tree, Random Forest, XGBoost, LightGBM, and Isolation Forest.'),
        ('code', '''from ml.train import train_and_evaluate_all
metadata = train_and_evaluate_all()
print('Selected Algorithm:', metadata['selected_algorithm'])''')
    ]),
    ('06_model_evaluation.ipynb', 'Model Evaluation & ROC/PR Curves', [
        ('markdown', '# 06. Model Evaluation and Comparison\n\nComparative evaluation using PR-AUC, F1-Score, ROC-AUC, and Confusion Matrices.'),
        ('code', '''from ml.compare_models import run_model_comparison
run_model_comparison()
print('Comparison report and curves generated.')''')
    ]),
    ('07_model_explainability.ipynb', 'SHAP Explainability & Risk Scoring', [
        ('markdown', '# 07. Model Explainability with SHAP\n\nUsing TreeExplainer to compute exact feature attributions and risk scores for individual transactions.'),
        ('code', '''from ml.predict import FraudPredictor
predictor = FraudPredictor()
fraud_sample = {
    "step": 1, "type": "TRANSFER", "amount": 181.0,
    "nameOrig": "C1305486145", "oldbalanceOrg": 181.0, "newbalanceOrig": 0.0,
    "nameDest": "C553264065", "oldbalanceDest": 0.0, "newbalanceDest": 0.0
}
res = predictor.predict_transaction(fraud_sample)
print('Risk Score:', res['risk_score'], '| Category:', res['risk_category'])
for feat in res['top_contributing_features']:
    print(f"{feat['display_name']}: SHAP={feat['shap_value']:+.4f} -> {feat['explanation']}")''')
    ]),
]

def generate():
    out_dir = os.path.dirname(os.path.abspath(__file__))
    for fname, title, cells in notebook_defs:
        nb_cells = []
        for ctype, csrc in cells:
            nb_cells.append({
                'cell_type': ctype,
                'metadata': {},
                'source': csrc.splitlines(True),
                **({'execution_count': None, 'outputs': []} if ctype == 'code' else {})
            })
        nb_json = {
            'cells': nb_cells,
            'metadata': {
                'language_info': {'name': 'python', 'version': '3.14.0'},
                'kernelspec': {'name': 'python3', 'display_name': 'Python 3'}
            },
            'nbformat': 4,
            'nbformat_minor': 2
        }
        target_path = os.path.join(out_dir, fname)
        with open(target_path, 'w') as f:
            json.dump(nb_json, f, indent=2)
        print(f"Generated {target_path}")

if __name__ == '__main__':
    generate()
