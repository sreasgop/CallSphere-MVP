from flask import Flask, request, jsonify
from flask_cors import CORS
import mysql.connector
import random
import hashlib

app = Flask(__name__)
# Enable CORS so your Frontend (Port 80) can talk to Backend (Port 5000)
CORS(app) 

# --- DATABASE CONFIGURATION ---
# Change these if you set a password for your XAMPP MySQL
DB_CONFIG = {
    'host': 'localhost',
    'user': 'root',      # Default XAMPP user
    'password': '',      # Default XAMPP password is empty
    'database': 'voip_app'
}

def get_db_connection():
    try:
        conn = mysql.connector.connect(**DB_CONFIG)
        return conn
    except mysql.connector.Error as err:
        print(f"Error connecting to DB: {err}")
        return None

# --- UTILITIES ---

def generate_uid():
    """Generates a random 10-digit SIP Username (UID)"""
    # Range 1000000000 to 9999999999
    return str(random.randint(1000000000, 9999999999))

# def hash_password(password):
#     """Simple SHA256 hashing for security"""
#     return hashlib.sha256(password.encode()).hexdigest()
def hash_password(password):
    return password  # Storing plain text for Asterisk compatibility

# --- API ROUTES ---

@app.route('/api/register', methods=['POST'])
def register():
    data = request.json
    full_name = data.get('full_name')
    email = data.get('email')
    password = data.get('password')

    if not all([full_name, email, password]):
        return jsonify({'error': 'Missing fields'}), 400

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        # 1. Check if email exists
        cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
        if cursor.fetchone():
            return jsonify({'error': 'Email already registered'}), 409

        # 2. Generate Unique UID
        new_uid = generate_uid()
        
        # Ensure UID doesn't accidentally exist (rare, but safe)
        while True:
            cursor.execute("SELECT * FROM users WHERE sip_uid = %s", (new_uid,))
            if not cursor.fetchone():
                break
            new_uid = generate_uid()

        # 3. Insert User
        hashed_pw = hash_password(password)
        cursor.execute(
            "INSERT INTO users (full_name, email, password_hash, sip_uid) VALUES (%s, %s, %s, %s)",
            (full_name, email, hashed_pw, new_uid)
        )
        conn.commit()

        return jsonify({
            'message': 'Registration successful',
            'uid': new_uid,
            'full_name': full_name
        }), 201

    except Exception as e:
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        hashed_pw = hash_password(password)
        cursor.execute("SELECT id, full_name, email, sip_uid FROM users WHERE email = %s AND password_hash = %s", (email, hashed_pw))
        user = cursor.fetchone()

        if user:
            return jsonify({
                'success': True,
                'user': user
            }), 200
        else:
            return jsonify({'error': 'Invalid credentials'}), 401
    finally:
        cursor.close()
        conn.close()

@app.route('/api/contacts/add', methods=['POST'])
def add_contact():
    data = request.json
    user_id = data.get('user_id') # ID of the person adding the friend
    target_uid = data.get('target_uid') # UID of the friend

    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        # 1. Check if target UID exists
        cursor.execute("SELECT * FROM users WHERE sip_uid = %s", (target_uid,))
        friend = cursor.fetchone()

        if not friend:
            return jsonify({'error': 'User ID not found'}), 404
        
        if int(friend['id']) == int(user_id):
             return jsonify({'error': 'Cannot add yourself'}), 400

        # 2. Check if already added
        cursor.execute("SELECT * FROM contacts WHERE user_id = %s AND contact_uid = %s", (user_id, target_uid))
        if cursor.fetchone():
            return jsonify({'error': 'Contact already in list'}), 409

        # 3. Add to contacts
        cursor.execute(
            "INSERT INTO contacts (user_id, contact_uid, contact_name) VALUES (%s, %s, %s)",
            (user_id, target_uid, friend['full_name'])
        )
        conn.commit()

        return jsonify({
            'success': True,
            'contact': {
                'name': friend['full_name'],
                'uid': target_uid
            }
        }), 200

    except Exception as e:
        print(e)
        return jsonify({'error': str(e)}), 500
    finally:
        cursor.close()
        conn.close()

@app.route('/api/contacts/<user_id>', methods=['GET'])
def get_contacts(user_id):
    conn = get_db_connection()
    cursor = conn.cursor(dictionary=True)

    try:
        query = """
        SELECT c.contact_uid, c.contact_name 
        FROM contacts c 
        WHERE c.user_id = %s
        """
        cursor.execute(query, (user_id,))
        contacts = cursor.fetchall()

        return jsonify(contacts), 200
    finally:
        cursor.close()
        conn.close()

if __name__ == '__main__':
    print("-------------------------------------------------------")
    print(" Backend Running on Port 5000")
    print(" Ensure XAMPP MySQL is running!")
    print("-------------------------------------------------------")
    app.run(debug=True, host='0.0.0.0', port=5000)