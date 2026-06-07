"use client";

import { Alert, Button, Modal, Textarea } from "@mantine/core";
import { IconLock } from "@tabler/icons-react";

import { useWorkspaceEditorContext } from "./WorkspaceEditorProvider";

export function CreateFileModal() {
  const { opened, close, addNewFile, newFileName, setNewFileName, isReadOnly } = useWorkspaceEditorContext();

  return (
    <Modal opened={opened} onClose={close} title="Create New File" centered>
      {isReadOnly ? (
        <Alert color="orange" icon={<IconLock />}>
          Tidak dapat membuat file baru dalam mode read-only. Project ini sudah disubmit dan tidak dapat dimodifikasi.
        </Alert>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addNewFile();
          }}
        >
          <Textarea
            label="File Name"
            placeholder="e.g., NewClass.java"
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            minRows={1}
            autosize
            mb="md"
            required
          />
          <Button type="submit" fullWidth>
            Create File
          </Button>
        </form>
      )}
    </Modal>
  );
}