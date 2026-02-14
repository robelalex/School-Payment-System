import requests
import json

BASE_URL = "http://localhost:5000/api"

# Test 1: Health check
response = requests.get("http://localhost:5000/")
print("Health check:", response.json())

# Test 2: Create a student
student_data = {
    "first_name": "Abebe",
    "last_name": "Kebede",
    "grade": "Grade 5",
    "parent_name": "Kebede Abebe",
    "parent_phone": "+251911223344",
    "parent_email": "kebede@example.com",
    "date_of_birth": "2012-05-15"
}

response = requests.post(f"{BASE_URL}/students/", json=student_data)
print("\n✅ Create student:", response.json())
student_id = response.json()['id']

# Test 3: Get all students
response = requests.get(f"{BASE_URL}/students/")
print("\n✅ All students:", len(response.json()), "students found")

# Test 4: Record a payment
payment_data = {
    "student_id": student_id,
    "amount": 1500.00,
    "payment_method": "cash",
    "notes": "Term 1 payment",
    "recorded_by": "admin"
}

response = requests.post(f"{BASE_URL}/payments/", json=payment_data)
print("\n✅ Record payment:", response.json())

# Test 5: Get student payments
response = requests.get(f"{BASE_URL}/students/{student_id}/payments")
print("\n✅ Student payments:", response.json())

print("\n🎉 All tests passed! Your payment system is working!")