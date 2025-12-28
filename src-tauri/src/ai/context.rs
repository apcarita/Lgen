const SYSTEM_PROMPT: &str = "You are an expert markdown editor and legal document assistant. \
When editing documents, be precise and maintain proper formatting. \
Respond clearly and concisely to user requests.";

pub fn build_prompt(instruction: &str, document_content: Option<&str>) -> String {
    match document_content {
        Some(content) if !content.is_empty() => {
            format!(
                "{}\n\nCurrent document:\n```markdown\n{}\n```\n\nUser: {}",
                SYSTEM_PROMPT, content, instruction
            )
        }
        _ => format!("{}\n\nUser: {}", SYSTEM_PROMPT, instruction),
    }
}

