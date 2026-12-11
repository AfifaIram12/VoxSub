import os
import sys
import time
import requests
import json
import uuid

BASE_URL = "http://127.0.0.1:8000/api"

def run_phase5_tests():
    print("==================================================")
    print("        STARTING VOXSUB PHASE 5 INTEGRATION TESTS ")
    print("==================================================")

    # 1. Health check
    print("\n--- 1. Testing GET /api/health ---")
    res = requests.get(f"{BASE_URL}/health")
    assert res.status_code == 200, f"Health check failed: {res.status_code}"
    print("PASS: Health check online.")

    # 2. Supported Translation Languages
    print("\n--- 2. Testing GET /api/translation/languages ---")
    res = requests.get(f"{BASE_URL}/translation/languages")
    assert res.status_code == 200, f"Languages endpoint failed: {res.status_code}"
    data = res.json()
    assert "languages" in data and len(data["languages"]) > 5
    print(f"PASS: Supported translation languages: {len(data['languages'])} available.")

    # 3. Setup a completed test job with speakers
    print("\n--- 3. Setting Up Test Job for Phase 5 Advanced Features ---")
    from database import create_job, update_job_status, get_job, delete_job
    test_job_id = f"test-p5-{uuid.uuid4().hex[:8]}"

    initial_segments = [
        {"id": 1, "start": 0.0, "end": 2.5, "text": "Hello and welcome to VoxSub.", "speaker": "SPEAKER_00"},
        {"id": 2, "start": 2.5, "end": 5.0, "text": "This audio converter provides automated captions.", "speaker": "SPEAKER_01"}
    ]
    initial_text = "Hello and welcome to VoxSub. This audio converter provides automated captions."

    create_job(
        job_id=test_job_id,
        original_filename="multi_speaker_test.wav",
        stored_filename="sample_audio.wav", # Using existing wav
        status="completed",
        language="en",
        duration=6.0,
        transcript=initial_text,
        segments_json=json.dumps(initial_segments)
    )

    job = get_job(test_job_id)
    assert job is not None
    assert len(job["segments"]) == 2
    print(f"PASS: Initialized completed test job '{test_job_id}' with 2 speakers.")

    # 4. Test Translation Endpoint
    print("\n--- 4. Testing POST /api/jobs/{job_id}/translate (Spanish: 'es') ---")
    res = requests.post(
        f"{BASE_URL}/jobs/{test_job_id}/translate",
        json={"target_language": "es"}
    )
    assert res.status_code == 200, f"Translation failed ({res.status_code}): {res.text}"
    trans_data = res.json()
    assert trans_data["target_language"] == "es"
    assert len(trans_data["segments"]) == 2
    # Verify timestamps preserved
    assert trans_data["segments"][0]["start"] == 0.0
    assert trans_data["segments"][0]["end"] == 2.5
    # Verify text translated and speakers preserved
    assert len(trans_data["segments"][0]["text"]) > 0
    assert trans_data["segments"][0]["speaker"] == "SPEAKER_00"
    print(f"PASS: Translated to Spanish:\n  '{trans_data['transcript']}'")

    # 5. Verify Original Preserved Separately from Translation
    print("\n--- 5. Verifying Original vs Translated Separation ---")
    reloaded_job = get_job(test_job_id)
    assert reloaded_job["transcript"] == initial_text, "Original transcript must remain untouched!"
    assert reloaded_job["segments"][0]["text"] == "Hello and welcome to VoxSub."
    assert "es" in reloaded_job["translations"]
    print("PASS: Original transcript strictly preserved; translations stored separately.")

    # 6. Test GET /api/jobs/{job_id}/translations
    print("\n--- 6. Testing GET /api/jobs/{job_id}/translations ---")
    res = requests.get(f"{BASE_URL}/jobs/{test_job_id}/translations")
    assert res.status_code == 200
    translations_resp = res.json()
    assert "es" in translations_resp["translations"]
    assert "es" in translations_resp["available_languages"]
    print("PASS: Retrieved saved translations successfully.")

    # 7. Test Download with Translated Language and Speaker Labels
    print("\n--- 7. Testing Subtitle Downloads (Translated & Speaker Labels) ---")
    # Download translated SRT
    res_srt = requests.get(f"{BASE_URL}/jobs/{test_job_id}/download?format=srt&language=es")
    assert res_srt.status_code == 200
    assert "00:00:00,000 --> 00:00:02,500" in res_srt.text
    print(f"PASS: Translated SRT download verified.")

    # Download TXT with speaker labels
    res_txt = requests.get(f"{BASE_URL}/jobs/{test_job_id}/download?format=txt&include_speakers=true")
    assert res_txt.status_code == 200
    assert "[SPEAKER_00]" in res_txt.text
    assert "[SPEAKER_01]" in res_txt.text
    print(f"PASS: Speaker-labeled TXT export verified:\n{res_txt.text}")

    # 8. Test Speaker Renaming
    print("\n--- 8. Testing PATCH /api/jobs/{job_id}/speakers (Rename SPEAKER_00 -> 'Alice') ---")
    res_rename = requests.patch(
        f"{BASE_URL}/jobs/{test_job_id}/speakers",
        json={"old_speaker": "SPEAKER_00", "new_speaker": "Alice"}
    )
    assert res_rename.status_code == 200
    renamed_job = get_job(test_job_id)
    assert renamed_job["segments"][0]["speaker"] == "Alice"
    assert renamed_job["speakers"].get("SPEAKER_00") == "Alice"
    print(f"PASS: Speaker successfully renamed across all job segments.")

    # 9. Test Job Cancellation
    print("\n--- 9. Testing POST /api/jobs/{job_id}/cancel ---")
    cancel_job_id = f"test-cancel-{uuid.uuid4().hex[:6]}"
    create_job(
        job_id=cancel_job_id,
        original_filename="cancel_test.wav",
        stored_filename="sample_audio.wav",
        status="queued"
    )
    res_cancel = requests.post(f"{BASE_URL}/jobs/{cancel_job_id}/cancel")
    assert res_cancel.status_code == 200
    assert res_cancel.json()["status"] == "cancelled"
    cancelled_job = get_job(cancel_job_id)
    assert cancelled_job["status"] == "cancelled"
    print("PASS: Job cancellation registered successfully.")

    # 10. Test Job Retry
    print("\n--- 10. Testing POST /api/jobs/{job_id}/retry ---")
    res_retry = requests.post(f"{BASE_URL}/jobs/{cancel_job_id}/retry")
    assert res_retry.status_code == 200
    retried_job = get_job(cancel_job_id)
    assert retried_job["status"] == "queued"
    print("PASS: Job retry successfully re-queued job.")

    # 11. Test Speaker Diarization Module
    print("\n--- 11. Testing Diarization Acoustic Clustering ---")
    from diarization import diarize_audio_segments
    test_segs = [
        {"id": 1, "start": 0.0, "end": 1.2, "text": "First speaker segment"},
        {"id": 2, "start": 1.2, "end": 2.5, "text": "Second speaker segment"}
    ]
    diarized = diarize_audio_segments("sample_audio.wav", test_segs)
    assert len(diarized) == 2
    assert "speaker" in diarized[0]
    print(f"PASS: Diarization assigned speaker labels: {diarized[0]['speaker']}, {diarized[1]['speaker']}")

    # Clean up test jobs
    delete_job(test_job_id)
    delete_job(cancel_job_id)

    print("\n================ ALL PHASE 5 BACKEND TESTS PASSED ================\n")

if __name__ == "__main__":
    run_phase5_tests()
