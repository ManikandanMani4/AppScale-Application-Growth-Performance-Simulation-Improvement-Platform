
from app.database.firebase import initialize_firebase

try:
    db = initialize_firebase()

    db.collection("connection_tests").document("test").set({
        "status": "connected",
        "project": "AppScale"
    })

    print("Firebase Firestore connected successfully!")

except Exception as error:
    print("Firebase connection failed:")
    print(error)
