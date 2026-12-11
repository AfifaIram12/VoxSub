import os
import requests
import io
import time

BASE_URL = "http://127.0.0.1:8000/api"

def test_health():
    print("\n--- 1. Testing GET /api/health ---")
    res = requests.get(f"{BASE_URL}/health")
    assert res.status_code == 200, f"Health check failed: {res.status_code}"
    data = res.json()
    assert data["status"] == "ok", "Expected status 'ok'"
    assert data["database"] == "connected", "Expected database 'connected'"
    print(f"PASS: Health check returned {data}")

def test_initial_jobs():
    print("\n--- 2. Testing GET /api/jobs ---")
    res = requests.get(f"{BASE_URL}/jobs")
    assert res.status_code == 200, f"Get jobs failed: {res.status_code}"
    data = res.json()
    assert "jobs" in data, "Expected 'jobs' key"
    print(f"PASS: GET /api/jobs returned {len(data['jobs'])} jobs.")

def test_upload_validation_and_persistence():
    print("\n--- 3. Testing POST /api/transcribe (Valid File) ---")
    sample_content = b"RIFF....WAVEfmt ....data...." # Fake wav bytes
    files = {"file": ("test_sample.wav", io.BytesIO(sample_content), "audio/wav")}
    data = {"language": "en", "model": "tiny"}

    res = requests.post(f"{BASE_URL}/transcribe", files=files, data=data)
    assert res.status_code == 202, f"Transcribe upload failed: {res.status_code} - {res.text}"
    resp_data = res.json()
    assert "job_id" in resp_data, "Expected 'job_id' in response"
    job_id = resp_data["job_id"]
    print(f"PASS: File uploaded, job_id generated: {job_id}")

    print("\n--- 4. Testing GET /api/jobs/{job_id} ---")
    res_job = requests.get(f"{BASE_URL}/jobs/{job_id}")
    assert res_job.status_code == 200, f"Get job failed: {res_job.status_code}"
    job_details = res_job.json()
    assert job_details["id"] == job_id
    assert job_details["original_filename"] == "test_sample.wav"
    print(f"Debug: job status is '{job_details.get('status')}'")
    assert job_details["status"] in ("pending", "queued", "processing", "completed", "failed")
    print(f"PASS: Job persisted in SQLite with details: {job_details['id']}, original: {job_details['original_filename']}")
    return job_id

def test_invalid_upload_extension():
    print("\n--- 5. Testing POST /api/transcribe (Invalid Extension Rejection) ---")
    fake_exe = b"MZ....This program cannot be run in DOS mode."
    files = {"file": ("malicious.exe", io.BytesIO(fake_exe), "application/octet-stream")}
    res = requests.post(f"{BASE_URL}/transcribe", files=files)
    assert res.status_code == 400, f"Expected 400 Bad Request, got {res.status_code}"
    print(f"PASS: Invalid extension correctly rejected with HTTP 400: {res.json()['detail']}")

def test_empty_file_upload():
    print("\n--- 6. Testing POST /api/transcribe (Empty File Rejection) ---")
    empty_content = b""
    files = {"file": ("empty.mp3", io.BytesIO(empty_content), "audio/mpeg")}
    res = requests.post(f"{BASE_URL}/transcribe", files=files)
    assert res.status_code == 400, f"Expected 400 Bad Request, got {res.status_code}"
    print(f"PASS: Empty file correctly rejected with HTTP 400: {res.json()['detail']}")

def test_download_validation(job_id):
    print("\n--- 7. Testing GET /api/jobs/{job_id}/download Validation ---")
    # Test invalid format
    res_bad_fmt = requests.get(f"{BASE_URL}/jobs/{job_id}/download?format=pdf")
    assert res_bad_fmt.status_code == 400, f"Expected 400 for invalid format, got {res_bad_fmt.status_code}"
    print(f"PASS: Invalid format rejected with HTTP 400: {res_bad_fmt.json()['detail']}")

    # Test pending job download rejection (since transcript is not ready yet)
    res_pending = requests.get(f"{BASE_URL}/jobs/{job_id}/download?format=srt")
    assert res_pending.status_code == 400, f"Expected 400 for pending job, got {res_pending.status_code}"
    print(f"PASS: Pending job download correctly rejected with HTTP 400: {res_pending.json()['detail']}")

def test_completed_job_download():
    print("\n--- 8. Testing Download for Completed Job with Segments ---")
    # Direct insertion or update to simulate a completed job
    import database
    import uuid
    completed_job_id = f"job-test-complete-{uuid.uuid4().hex[:6]}"
    sample_segments = [
        {"id": 1, "start": 0.0, "end": 2.5, "text": "Hello world"},
        {"id": 2, "start": 2.5, "end": 5.0, "text": "Testing VoxSub"}
    ]
    import json
    database.create_job(
        job_id=completed_job_id,
        original_filename="sample_audio.mp3",
        stored_filename="sample_stored.mp3",
        status="completed",
        transcript="Hello world Testing VoxSub",
        segments_json=json.dumps(sample_segments)
    )

    res_srt = requests.get(f"{BASE_URL}/jobs/{completed_job_id}/download?format=srt")
    assert res_srt.status_code == 200, f"Expected 200 OK, got {res_srt.status_code}"
    assert "00:00:00,000 --> 00:00:02,500" in res_srt.text
    print(f"PASS: SRT download generated valid subtitles:\n{res_srt.text.strip()}")

    res_vtt = requests.get(f"{BASE_URL}/jobs/{completed_job_id}/download?format=vtt")
    assert res_vtt.status_code == 200
    assert "WEBVTT" in res_vtt.text
    print("PASS: VTT download generated valid WebVTT format.")

    res_txt = requests.get(f"{BASE_URL}/jobs/{completed_job_id}/download?format=txt")
    assert res_txt.status_code == 200
    assert res_txt.text == "Hello world Testing VoxSub"
    print("PASS: TXT download generated valid text.")

if __name__ == "__main__":
    test_health()
    test_initial_jobs()
    created_id = test_upload_validation_and_persistence()
    test_invalid_upload_extension()
    test_empty_file_upload()
    test_download_validation(created_id)
    test_completed_job_download()
    print("\n================ ALL BACKEND TESTS PASSED ================\n")
