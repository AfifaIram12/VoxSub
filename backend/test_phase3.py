import time
import requests
import os
import sys

BASE_URL = "http://127.0.0.1:8000/api"

def test_health():
    print("\n--- 1. Testing GET /api/health ---")
    res = requests.get(f"{BASE_URL}/health")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    data = res.json()
    assert data["engine"] == "faster-whisper", f"Expected engine 'faster-whisper', got {data.get('engine')}"
    assert data["device"] == "cpu", f"Expected device 'cpu', got {data.get('device')}"
    print(f"PASS: Health check reports: {data}")

def test_successful_transcription():
    print("\n--- 2. Testing Successful Transcription with sample_audio.wav (Model: Tiny) ---")
    wav_path = "sample_audio.wav"
    assert os.path.exists(wav_path), "sample_audio.wav does not exist!"

    with open(wav_path, "rb") as f:
        files = {"file": ("sample_audio.wav", f, "audio/wav")}
        data = {"model": "tiny", "language": "auto"}
        res = requests.post(f"{BASE_URL}/transcribe", files=files, data=data)

    assert res.status_code == 202, f"Expected 202 Accepted, got {res.status_code}: {res.text}"
    resp = res.json()
    job_id = resp["job_id"]
    print(f"PASS: Upload accepted, job_id: {job_id}, status: {resp['status']}")

    print(f"Polling job {job_id} until completion...")
    start_time = time.time()
    final_job = None

    while time.time() - start_time < 90:  # Allow up to 90s for first model download and inference
        time.sleep(2)
        r = requests.get(f"{BASE_URL}/jobs/{job_id}")
        assert r.status_code == 200, f"Expected 200, got {r.status_code}"
        job_data = r.json()
        status = job_data["status"]
        print(f"  Status: {status} (elapsed: {int(time.time() - start_time)}s)")

        if status == "completed":
            final_job = job_data
            break
        elif status == "failed":
            raise AssertionError(f"Job unexpectedly failed: {job_data.get('error_message')}")

    assert final_job is not None, "Job timed out before completion"
    assert final_job["status"] == "completed"
    assert final_job["duration"] is not None
    assert final_job["duration"] > 0
    print(f"PASS: Transcription completed successfully!")
    print(f"  Detected Language: {final_job.get('language')}")
    print(f"  Duration: {final_job.get('duration')}s")
    print(f"  Transcript: '{final_job.get('transcript')}'")
    print(f"  Segments Count: {len(final_job.get('segments', []))}")
    return job_id

def test_failed_transcription_corrupt_file():
    print("\n--- 3. Testing Failure Handling with corrupt_audio.wav ---")
    corrupt_path = "corrupt_audio.wav"
    assert os.path.exists(corrupt_path), "corrupt_audio.wav does not exist!"

    with open(corrupt_path, "rb") as f:
        files = {"file": ("corrupt_audio.wav", f, "audio/wav")}
        data = {"model": "tiny"}
        res = requests.post(f"{BASE_URL}/transcribe", files=files, data=data)

    assert res.status_code == 202, f"Expected 202, got {res.status_code}"
    job_id = res.json()["job_id"]
    print(f"PASS: Corrupt file uploaded, job_id: {job_id}")

    print(f"Polling corrupt job {job_id} until failure detected...")
    start_time = time.time()
    failed_job = None

    while time.time() - start_time < 30:
        time.sleep(1.5)
        r = requests.get(f"{BASE_URL}/jobs/{job_id}")
        job_data = r.json()
        status = job_data["status"]
        print(f"  Status: {status}")

        if status == "failed":
            failed_job = job_data
            break
        elif status == "completed":
            raise AssertionError("Corrupt file should NOT be marked completed!")

    assert failed_job is not None, "Job timed out waiting for failure transition"
    assert failed_job["status"] == "failed"
    assert failed_job.get("error_message") is not None
    print(f"PASS: Job correctly marked as failed with error: {failed_job['error_message']}")

def test_downloads(job_id):
    print("\n--- 4. Testing Export Formats for Completed Job ---")
    for fmt in ["txt", "srt", "vtt"]:
        res = requests.get(f"{BASE_URL}/jobs/{job_id}/download?format={fmt}")
        assert res.status_code == 200, f"Download {fmt} failed with {res.status_code}"
        print(f"PASS: Download format '{fmt}' returned 200 OK (length: {len(res.text)} bytes)")

if __name__ == "__main__":
    test_health()
    completed_id = test_successful_transcription()
    test_failed_transcription_corrupt_file()
    test_downloads(completed_id)
    print("\n================ ALL PHASE 3 TESTS PASSED ================\n")
