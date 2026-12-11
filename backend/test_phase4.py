import os
import sys
import time
import requests
import json

BASE_URL = "http://127.0.0.1:8000/api"

def run_phase4_tests():
    print("==================================================")
    print("        STARTING VOXSUB PHASE 4 INTEGRATION TESTS ")
    print("==================================================")

    # 1. Health check
    print("\n--- 1. Testing GET /api/health ---")
    res = requests.get(f"{BASE_URL}/health")
    assert res.status_code == 200, f"Health check failed: {res.status_code}"
    health = res.json()
    assert health["status"] == "ok"
    print(f"PASS: Health check reports: {health['engine']} on {health['device']}")

    # 2. Get existing completed job or create test job directly in DB
    print("\n--- 2. Setting Up Test Job for Phase 4 Subtitle Editor ---")
    from database import create_job, update_job_status, get_job
    import uuid

    test_job_id = f"test-p4-{uuid.uuid4().hex[:8]}"
    initial_segments = [
        {"id": 1, "start": 0.0, "end": 2.5, "text": "Welcome to VoxSub subtitle editor."},
        {"id": 2, "start": 2.5, "end": 5.0, "text": "This is the original automated transcript."}
    ]
    initial_text = "Welcome to VoxSub subtitle editor. This is the original automated transcript."

    create_job(
        job_id=test_job_id,
        original_filename="sample_presentation.mp4",
        stored_filename="sample_audio.wav", # Using existing sample file in uploads
        status="completed",
        language="en",
        language_confidence=0.98,
        duration=10.0,
        transcript=initial_text,
        segments_json=json.dumps(initial_segments)
    )

    job = get_job(test_job_id)
    assert job is not None
    assert len(job["segments"]) == 2
    print(f"PASS: Test job initialized with ID: {test_job_id}")

    # 3. Test GET /api/jobs/{job_id}/segments
    print("\n--- 3. Testing GET /api/jobs/{job_id}/segments ---")
    res = requests.get(f"{BASE_URL}/jobs/{test_job_id}/segments")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}"
    seg_data = res.json()
    assert seg_data["job_id"] == test_job_id
    assert len(seg_data["segments"]) == 2
    print(f"PASS: Retrieved {len(seg_data['segments'])} segments via segments endpoint.")

    # 4. Test PUT /api/jobs/{job_id}/segments (Valid Update with multilingual content)
    print("\n--- 4. Testing PUT /api/jobs/{job_id}/segments (Valid Update & Multilingual) ---")
    edited_segments = [
        {"id": 1, "start": 0.0, "end": 2.2, "text": "Welcome to VoxSub Interactive Subtitle Editor!"},
        {"id": 2, "start": 2.2, "end": 4.5, "text": "Now supporting split, merge and precision timestamps."},
        {"id": 3, "start": 4.5, "end": 7.0, "text": "नमस्ते! यह संपादित सबटाइटिल है। (Hindi support verified)"}
    ]
    payload = {"segments": edited_segments}
    res = requests.put(f"{BASE_URL}/jobs/{test_job_id}/segments", json=payload)
    assert res.status_code == 200, f"Expected 200 OK, got {res.status_code}: {res.text}"
    update_resp = res.json()
    assert update_resp["segments_count"] == 3
    print(f"PASS: Updated to 3 segments successfully.")

    # Verify persistence in database and preservation of original
    reloaded_job = get_job(test_job_id)
    assert len(reloaded_job["segments"]) == 3
    assert reloaded_job["segments"][0]["text"] == "Welcome to VoxSub Interactive Subtitle Editor!"
    assert reloaded_job["segments"][2]["text"] == "नमस्ते! यह संपादित सबटाइटिल है। (Hindi support verified)"
    assert reloaded_job.get("original_segments") is not None
    assert len(reloaded_job["original_segments"]) == 2, "Original segments must be preserved!"
    assert reloaded_job["original_segments"][0]["text"] == "Welcome to VoxSub subtitle editor."
    assert "नमस्ते" in reloaded_job["transcript"], "Reconstructed full transcript must contain edited text."
    print("PASS: Verified SQLite persistence, transcript reconstruction, and original transcript preservation.")

    # 5. Validation Test: Reject start >= end
    print("\n--- 5. Testing Validation: End time <= Start time ---")
    invalid_payload = {
        "segments": [
            {"id": 1, "start": 3.0, "end": 2.0, "text": "Invalid timing"}
        ]
    }
    res = requests.put(f"{BASE_URL}/jobs/{test_job_id}/segments", json=invalid_payload)
    assert res.status_code == 422, f"Expected 422 Unprocessable Entity, got {res.status_code}"
    print(f"PASS: Correctly rejected invalid timing with 422.")

    # 6. Validation Test: Reject negative timestamps
    print("\n--- 6. Testing Validation: Negative timestamp ---")
    negative_payload = {
        "segments": [
            {"id": 1, "start": -1.5, "end": 2.0, "text": "Negative start"}
        ]
    }
    res = requests.put(f"{BASE_URL}/jobs/{test_job_id}/segments", json=negative_payload)
    assert res.status_code == 422, f"Expected 422, got {res.status_code}"
    print(f"PASS: Correctly rejected negative timestamp with 422.")

    # 7. Validation Test: Reject segment exceeding media duration
    print("\n--- 7. Testing Validation: Exceeding media duration ---")
    exceed_payload = {
        "segments": [
            {"id": 1, "start": 25.0, "end": 30.0, "text": "Beyond duration (job duration is 10.0s)"}
        ]
    }
    res = requests.put(f"{BASE_URL}/jobs/{test_job_id}/segments", json=exceed_payload)
    assert res.status_code == 422, f"Expected 422, got {res.status_code}"
    print(f"PASS: Correctly rejected timestamp exceeding duration: {res.json()['detail']}")

    # 8. Validation Test: Non-existent job
    print("\n--- 8. Testing Validation: Non-existent Job ID ---")
    res = requests.put(f"{BASE_URL}/jobs/non-existent-id/segments", json=payload)
    assert res.status_code == 404, f"Expected 404, got {res.status_code}"
    print(f"PASS: Correctly returned 404 for non-existent job.")

    # 9. Test Exports use edited segments
    print("\n--- 9. Testing Downloads with Edited Subtitles (SRT, VTT, TXT) ---")
    # SRT
    res_srt = requests.get(f"{BASE_URL}/jobs/{test_job_id}/download?format=srt")
    assert res_srt.status_code == 200
    srt_text = res_srt.content.decode("utf-8")
    assert "Welcome to VoxSub Interactive Subtitle Editor!" in srt_text
    assert "नमस्ते! यह संपादित सबटाइटिल है।" in srt_text
    assert "00:00:00,000 --> 00:00:02,200" in srt_text
    assert "1\n" in srt_text and "2\n" in srt_text and "3\n" in srt_text
    print(f"PASS: SRT export verified with edited subtitles and Hindi characters.")

    # VTT
    res_vtt = requests.get(f"{BASE_URL}/jobs/{test_job_id}/download?format=vtt")
    assert res_vtt.status_code == 200
    vtt_text = res_vtt.content.decode("utf-8")
    assert vtt_text.startswith("WEBVTT")
    assert "00:00:00.000 --> 00:00:02.200" in vtt_text
    assert "नमस्ते! यह संपादित सबटाइटिल है।" in vtt_text
    print(f"PASS: VTT export verified with valid WEBVTT headers and timecodes.")

    # TXT
    res_txt = requests.get(f"{BASE_URL}/jobs/{test_job_id}/download?format=txt")
    assert res_txt.status_code == 200
    txt_text = res_txt.content.decode("utf-8")
    assert "Welcome to VoxSub Interactive Subtitle Editor!" in txt_text
    assert "नमस्ते" in txt_text
    print(f"PASS: TXT export verified with edited transcript text.")

    # Clean up test job
    from database import delete_job
    delete_job(test_job_id)
    print("\n================ ALL PHASE 4 BACKEND TESTS PASSED ================\n")

if __name__ == "__main__":
    run_phase4_tests()
