"""Templates de scripts ML préconstruits — tous définis AVANT le dict TEMPLATES."""

# ── ML classique ──────────────────────────────────────────────────────────────

CLASSIFICATION_SKLEARN = '''# Classification (RandomForest - courbe par paliers)
import os, json
import numpy as np, pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_score, recall_score, f1_score, confusion_matrix, log_loss
import joblib

df = pd.read_csv(os.environ["DATASET_PATH"])
X = df.iloc[:,:-1].select_dtypes(include="number").fillna(0)
y = df.iloc[:,-1].astype(str)
X_tr,X_te,y_tr,y_te = train_test_split(X,y,test_size=0.2,random_state=42)
classes = np.unique(y_tr)
clf = RandomForestClassifier(n_estimators=10,warm_start=True,random_state=42)
metrics=[]
for epoch,n in enumerate(range(10,110,10),1):
    clf.n_estimators=n; clf.fit(X_tr,y_tr)
    acc=accuracy_score(y_tr,clf.predict(X_tr))
    val_acc=accuracy_score(y_te,clf.predict(X_te))
    loss=log_loss(y_tr,clf.predict_proba(X_tr),labels=classes)
    val_loss=log_loss(y_te,clf.predict_proba(X_te),labels=classes)
    print(f">> Palier {epoch}/10 ({n} arbres) acc={acc:.4f} val_acc={val_acc:.4f}")
    metrics.append({"epoch":epoch,"accuracy":acc,"val_accuracy":val_acc,"loss":loss,"val_loss":val_loss})
y_pred=clf.predict(X_te)
prec=precision_score(y_te,y_pred,average="weighted",zero_division=0)
rec=recall_score(y_te,y_pred,average="weighted",zero_division=0)
f1=f1_score(y_te,y_pred,average="weighted",zero_division=0)
cm=confusion_matrix(y_te,y_pred).tolist()
metrics[-1]["custom_json"]={"precision":prec,"recall":rec,"f1":f1,"confusion_matrix":cm,"labels":sorted(map(str,classes))}
with open(os.environ["METRICS_FILE"],"w") as f: json.dump(metrics,f)
joblib.dump(clf,os.path.join(os.environ["OUTPUT_DIR"],"model.pkl"))
print(">> Modele sauvegarde: model.pkl")
'''

REGRESSION_SKLEARN = '''# Regression lineaire
import os, json
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_squared_error, r2_score
import joblib

df = pd.read_csv(os.environ["DATASET_PATH"])
X=df.iloc[:,:-1].select_dtypes(include="number").fillna(0)
y=df.iloc[:,-1]
X_tr,X_te,y_tr,y_te=train_test_split(X,y,test_size=0.2,random_state=42)
reg=LinearRegression().fit(X_tr,y_tr)
pred=reg.predict(X_te)
mse=mean_squared_error(y_te,pred); r2=r2_score(y_te,pred)
print(f">> MSE:{mse:.4f} R2:{r2:.4f}")
metrics=[{"epoch":1,"loss":mse,"custom_json":{"r2":r2,"mse":mse}}]
with open(os.environ["METRICS_FILE"],"w") as f: json.dump(metrics,f)
joblib.dump(reg,os.path.join(os.environ["OUTPUT_DIR"],"model.pkl"))
print(">> Modele sauvegarde: model.pkl")
'''

CLUSTERING_SKLEARN = '''# Clustering KMeans
import os, json
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
import joblib

df=pd.read_csv(os.environ["DATASET_PATH"])
X=df.select_dtypes(include="number").fillna(0)
km=KMeans(n_clusters=3,n_init=10,random_state=42).fit(X)
sil=silhouette_score(X,km.labels_)
print(f">> Silhouette:{sil:.4f}")
metrics=[{"epoch":1,"custom_json":{"silhouette":sil,"inertia":km.inertia_}}]
with open(os.environ["METRICS_FILE"],"w") as f: json.dump(metrics,f)
joblib.dump(km,os.path.join(os.environ["OUTPUT_DIR"],"model.pkl"))
print(">> Modele sauvegarde: model.pkl")
'''

NEURAL_NET_SKLEARN = '''# Reseau de neurones MLP - metriques epoch par epoch
import os, json
import numpy as np, pandas as pd
from sklearn.neural_network import MLPClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import accuracy_score, log_loss, confusion_matrix
import joblib

df=pd.read_csv(os.environ["DATASET_PATH"])
X=df.iloc[:,:-1].select_dtypes(include="number").fillna(0)
y=df.iloc[:,-1].astype(str)
X=StandardScaler().fit_transform(X)
X_tr,X_te,y_tr,y_te=train_test_split(X,y,test_size=0.2,random_state=42)
classes=np.unique(y_tr)
clf=MLPClassifier(hidden_layer_sizes=(64,32),max_iter=1,warm_start=True,random_state=42)
EPOCHS=30; metrics=[]
for epoch in range(1,EPOCHS+1):
    clf.fit(X_tr,y_tr)
    acc=accuracy_score(y_tr,clf.predict(X_tr))
    val_acc=accuracy_score(y_te,clf.predict(X_te))
    loss=log_loss(y_tr,clf.predict_proba(X_tr),labels=classes)
    val_loss=log_loss(y_te,clf.predict_proba(X_te),labels=classes)
    print(f">> Epoch {epoch}/{EPOCHS} acc={acc:.4f} val_acc={val_acc:.4f}")
    metrics.append({"epoch":epoch,"accuracy":acc,"val_accuracy":val_acc,"loss":loss,"val_loss":val_loss})
cm=confusion_matrix(y_te,clf.predict(X_te)).tolist()
metrics[-1]["custom_json"]={"confusion_matrix":cm,"labels":sorted(map(str,classes))}
with open(os.environ["METRICS_FILE"],"w") as f: json.dump(metrics,f)
joblib.dump(clf,os.path.join(os.environ["OUTPUT_DIR"],"model.pkl"))
print(">> Modele sauvegarde: model.pkl")
'''

CNN_IMAGE_KERAS = '''# CNN classification images (TensorFlow/Keras)
import os, json
import tensorflow as tf
from tensorflow.keras import layers, models

DATA_DIR=os.environ["DATASET_PATH"]; IMG_SIZE=(64,64); BATCH=16; EPOCHS=8
print(f">> Chargement images depuis {DATA_DIR}")
train_ds=tf.keras.utils.image_dataset_from_directory(DATA_DIR,validation_split=0.2,subset="training",seed=42,image_size=IMG_SIZE,batch_size=BATCH)
val_ds=tf.keras.utils.image_dataset_from_directory(DATA_DIR,validation_split=0.2,subset="validation",seed=42,image_size=IMG_SIZE,batch_size=BATCH)
class_names=train_ds.class_names; n_classes=len(class_names)
print(f">> {n_classes} classes : {class_names}")
norm=layers.Rescaling(1./255)
train_ds=train_ds.map(lambda x,y:(norm(x),y)).prefetch(tf.data.AUTOTUNE)
val_ds=val_ds.map(lambda x,y:(norm(x),y)).prefetch(tf.data.AUTOTUNE)
model=models.Sequential([layers.Input(shape=(*IMG_SIZE,3)),layers.Conv2D(16,3,activation="relu"),layers.MaxPooling2D(),layers.Conv2D(32,3,activation="relu"),layers.MaxPooling2D(),layers.Flatten(),layers.Dense(64,activation="relu"),layers.Dense(n_classes,activation="softmax")])
model.compile(optimizer="adam",loss="sparse_categorical_crossentropy",metrics=["accuracy"])
metrics=[]
for epoch in range(1,EPOCHS+1):
    h=model.fit(train_ds,validation_data=val_ds,epochs=1,verbose=2)
    metrics.append({"epoch":epoch,"accuracy":float(h.history["accuracy"][0]),"val_accuracy":float(h.history["val_accuracy"][0]),"loss":float(h.history["loss"][0]),"val_loss":float(h.history["val_loss"][0])})
    print(f">> Epoch {epoch}/{EPOCHS}")
import numpy as np; from sklearn.metrics import confusion_matrix as cm_fn
y_true,y_pred=[],[]
for x,y in val_ds:
    y_true.extend(y.numpy().tolist()); y_pred.extend(np.argmax(model.predict(x,verbose=0),axis=1).tolist())
metrics[-1]["custom_json"]={"confusion_matrix":cm_fn(y_true,y_pred).tolist(),"labels":class_names}
with open(os.environ["METRICS_FILE"],"w") as f: json.dump(metrics,f)
model.save(os.path.join(os.environ["OUTPUT_DIR"],"model.h5"))
print(">> Modele sauvegarde: model.h5")
'''

RNN_TEXT_KERAS = '''# RNN texte (Keras LSTM)
import os, json
import numpy as np, pandas as pd
import tensorflow as tf
from tensorflow.keras import layers, models
from sklearn.metrics import confusion_matrix

df=pd.read_csv(os.environ["DATASET_PATH"])
texts=df.iloc[:,0].astype(str).values
labels,class_names=pd.factorize(df.iloc[:,-1].astype(str))
n_classes=len(class_names); n=len(texts); split=int(n*0.8)
x_tr,x_te,y_tr,y_te=texts[:split],texts[split:],labels[:split],labels[split:]
VOCAB,SEQ=5000,50
vec=layers.TextVectorization(max_tokens=VOCAB,output_sequence_length=SEQ); vec.adapt(x_tr)
model=models.Sequential([layers.Input(shape=(1,),dtype=tf.string),vec,layers.Embedding(VOCAB,32),layers.Bidirectional(layers.LSTM(32)),layers.Dense(32,activation="relu"),layers.Dense(n_classes,activation="softmax")])
model.compile(optimizer="adam",loss="sparse_categorical_crossentropy",metrics=["accuracy"])
EPOCHS=8; metrics=[]
for epoch in range(1,EPOCHS+1):
    h=model.fit(x_tr,y_tr,validation_data=(x_te,y_te),epochs=1,batch_size=16,verbose=2)
    metrics.append({"epoch":epoch,"accuracy":float(h.history["accuracy"][0]),"val_accuracy":float(h.history["val_accuracy"][0]),"loss":float(h.history["loss"][0]),"val_loss":float(h.history["val_loss"][0])})
    print(f">> Epoch {epoch}/{EPOCHS}")
y_pred=np.argmax(model.predict(x_te,verbose=0),axis=1)
cm=confusion_matrix(y_te,y_pred).tolist()
metrics[-1]["custom_json"]={"confusion_matrix":cm,"labels":list(map(str,class_names))}
with open(os.environ["METRICS_FILE"],"w") as f: json.dump(metrics,f)
model.save(os.path.join(os.environ["OUTPUT_DIR"],"model.h5"))
print(">> Modele sauvegarde: model.h5")
'''

# ── HuggingFace ───────────────────────────────────────────────────────────────

HUGGINGFACE_INFERENCE = '''# HuggingFace Inference (pipeline)
import os, json
HF_KEY=os.environ.get("HF_API_KEY","")
if HF_KEY:
    import huggingface_hub; huggingface_hub.login(HF_KEY,add_to_git_credential=False)
from transformers import pipeline
print(">> Chargement distilbert-base-multilingual-cased...")
clf=pipeline("text-classification",model="distilbert-base-multilingual-cased")
samples=["Ce produit est excellent.","Tres decu, mauvaise qualite.","Livraison rapide, correct."]
results=clf(samples)
for txt,res in zip(samples,results): print(f">> [{res['label']} {res['score']:.2f}] {txt[:50]}")
metrics=[{"epoch":i+1,"accuracy":res["score"],"loss":1-res["score"],"custom_json":{"label":res["label"],"texte":s[:40]}} for i,(s,res) in enumerate(zip(samples,results))]
with open(os.environ["METRICS_FILE"],"w") as f: json.dump(metrics,f)
print(">> Inference HuggingFace terminee")
'''

HUGGINGFACE_FINETUNE = '''# HuggingFace Fine-tuning baseline (TF-IDF + LogisticRegression)
import os, json
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, f1_score
import joblib

df=pd.read_csv(os.environ["DATASET_PATH"])
X,y=df.iloc[:,0].astype(str),df.iloc[:,-1].astype(str)
X_tr,X_te,y_tr,y_te=train_test_split(X,y,test_size=0.2,random_state=42)
vec=TfidfVectorizer(max_features=5000,ngram_range=(1,2))
X_tr_v,X_te_v=vec.fit_transform(X_tr),vec.transform(X_te)
metrics=[]
for epoch,C in enumerate([0.01,0.1,1.0,10.0,100.0],1):
    clf=LogisticRegression(C=C,max_iter=300).fit(X_tr_v,y_tr)
    acc=accuracy_score(y_te,clf.predict(X_te_v))
    f1=f1_score(y_te,clf.predict(X_te_v),average="weighted",zero_division=0)
    print(f">> Epoch {epoch}/5 C={C} acc={acc:.4f} f1={f1:.4f}")
    metrics.append({"epoch":epoch,"accuracy":accuracy_score(y_tr,clf.predict(X_tr_v)),"val_accuracy":acc,"loss":1-accuracy_score(y_tr,clf.predict(X_tr_v)),"val_loss":1-acc,"custom_json":{"C":C,"f1":f1}})
joblib.dump({"vectorizer":vec,"classifier":clf},os.path.join(os.environ["OUTPUT_DIR"],"model.pkl"))
with open(os.environ["METRICS_FILE"],"w") as f: json.dump(metrics,f)
HF_KEY=os.environ.get("HF_API_KEY","")
print(">> Cle HuggingFace configuree" if HF_KEY else ">> Configurez votre cle HuggingFace dans Parametres pour le vrai fine-tuning.")
'''

# ── Computer Vision ───────────────────────────────────────────────────────────

CV_CLASSIFICATION = '''# CV Classification images (MobileNetV2 Transfer Learning)
import os, json
import numpy as np
import tensorflow as tf
from tensorflow.keras import layers, models, applications

DATA_DIR=os.environ["DATASET_PATH"]; IMG_SIZE=(96,96); BATCH=16; EPOCHS=8
print(f">> [CV] Chargement depuis {DATA_DIR}")
try:
    tr=tf.keras.utils.image_dataset_from_directory(DATA_DIR,validation_split=0.2,subset="training",seed=42,image_size=IMG_SIZE,batch_size=BATCH)
    va=tf.keras.utils.image_dataset_from_directory(DATA_DIR,validation_split=0.2,subset="validation",seed=42,image_size=IMG_SIZE,batch_size=BATCH)
    class_names=tr.class_names; n_classes=len(class_names)
except Exception as e:
    print(f">> Simulation : {e}")
    x=np.random.rand(200,*IMG_SIZE,3).astype("float32"); y=np.random.randint(0,2,200)
    tr=tf.data.Dataset.from_tensor_slices((x[:160],y[:160])).batch(BATCH)
    va=tf.data.Dataset.from_tensor_slices((x[160:],y[160:])).batch(BATCH)
    class_names=["classe_0","classe_1"]; n_classes=2
norm=layers.Rescaling(1./255)
tr=tr.map(lambda x,y:(norm(x),y)).prefetch(tf.data.AUTOTUNE)
va=va.map(lambda x,y:(norm(x),y)).prefetch(tf.data.AUTOTUNE)
base=applications.MobileNetV2(input_shape=(*IMG_SIZE,3),include_top=False,weights=None)
model=models.Sequential([base,layers.GlobalAveragePooling2D(),layers.Dense(128,activation="relu"),layers.Dropout(0.3),layers.Dense(n_classes,activation="softmax")])
model.compile(optimizer="adam",loss="sparse_categorical_crossentropy",metrics=["accuracy"])
metrics=[]
for epoch in range(1,EPOCHS+1):
    h=model.fit(tr,validation_data=va,epochs=1,verbose=2)
    metrics.append({"epoch":epoch,"accuracy":float(h.history["accuracy"][0]),"val_accuracy":float(h.history["val_accuracy"][0]),"loss":float(h.history["loss"][0]),"val_loss":float(h.history["val_loss"][0]),"custom_json":{"classes":class_names,"task":"cv_classification"}})
    print(f">> CV Epoch {epoch}/{EPOCHS}")
with open(os.environ["METRICS_FILE"],"w") as f: json.dump(metrics,f)
model.save(os.path.join(os.environ["OUTPUT_DIR"],"model.h5"))
print(f">> [CV] Termine — classes : {class_names}")
'''

CV_DETECTION = '''# CV Detection objets (simulation pipeline YOLO)
import os, json
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, f1_score
import joblib

print(">> [CV Detection] Pipeline simulation")
np.random.seed(42)
X=np.random.rand(300,20)
labels=np.random.choice(["background","objet_A","objet_B"],300,p=[0.6,0.25,0.15])
X_tr,X_te,y_tr,y_te=train_test_split(X,labels,test_size=0.2,random_state=42)
classes=np.unique(y_tr)
clf=RandomForestClassifier(n_estimators=10,warm_start=True,random_state=42)
metrics=[]
for epoch,n in enumerate(range(10,60,10),1):
    clf.n_estimators=n; clf.fit(X_tr,y_tr)
    acc=accuracy_score(y_te,clf.predict(X_te))
    f1=f1_score(y_te,clf.predict(X_te),average="weighted",zero_division=0)
    print(f">> Epoch {epoch} ({n} arbres) acc={acc:.3f} f1={f1:.3f}")
    metrics.append({"epoch":epoch,"accuracy":acc,"val_accuracy":acc,"loss":1-acc,"val_loss":1-acc,"custom_json":{"f1":f1,"classes":list(map(str,classes)),"task":"cv_detection"}})
with open(os.environ["METRICS_FILE"],"w") as f: json.dump(metrics,f)
joblib.dump(clf,os.path.join(os.environ["OUTPUT_DIR"],"model.pkl"))
print(">> [CV Detection] Modele sauvegarde (pour vrai YOLO : ultralytics/yolov8)")
'''

# ── Registre central (doit être APRÈS toutes les variables) ───────────────────

TEMPLATES: dict[str, str] = {
    "classification": CLASSIFICATION_SKLEARN,
    "regression": REGRESSION_SKLEARN,
    "clustering": CLUSTERING_SKLEARN,
    "reseau_neurones": NEURAL_NET_SKLEARN,
    "cnn_image": CNN_IMAGE_KERAS,
    "rnn_texte": RNN_TEXT_KERAS,
    "huggingface_inference": HUGGINGFACE_INFERENCE,
    "huggingface_finetune": HUGGINGFACE_FINETUNE,
    "cv_classification": CV_CLASSIFICATION,
    "cv_detection": CV_DETECTION,
}


def get_template(name: str) -> str:
    """Retourne le contenu d'un template par son nom."""
    return TEMPLATES.get(name, CLASSIFICATION_SKLEARN)
